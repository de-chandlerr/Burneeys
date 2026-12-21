import { randomInt, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { getPrisma } from "../../../../lib/prisma";
import { currentUser, currentTokenHash } from "../../../../lib/auth/session";
import { hashPassword, verifyPassword } from "../../../../lib/auth/password";
import { passwordHint } from "../../../../lib/auth/policy";
import { sendRegistrationEmail } from "../../../../lib/auth/registration-email";
const reply = (body: object, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (error: string, status = 400) => reply({ error }, status);
const expired = () => fail("Session expired. Please sign in again.", 401);
const unavailable = () =>
  fail("Could not complete this request. Please retry.", 503);
async function identify() {
  const user = await currentUser(),
    token = await currentTokenHash();
  return user && token && user.role === "CUSTOMER" ? { ...user, token } : null;
}
export async function GET() {
  try {
    const u = await identify();
    if (!u) return expired();
    const db = getPrisma();
    const [person, sessions] = await Promise.all([
      db.user.findUnique({
        where: { id: u.id },
        select: { passwordHash: true },
      }),
      db.session.findMany({
        where: { userId: u.id, expires: { gt: new Date() } },
        select: { id: true, device: true, expires: true, sessionToken: true },
        orderBy: { expires: "desc" },
      }),
    ]);
    if (!person || !sessions.some((x) => x.sessionToken === u.token))
      return expired();
    return reply({
      hasPassword: !!person.passwordHash,
      devices: sessions
        .map(({ id, device, expires, sessionToken }) => ({
          id,
          device,
          expires,
          current: sessionToken === u.token,
        }))
        .sort((a, b) => Number(b.current) - Number(a.current)),
    });
  } catch {
    return unavailable();
  }
}
// Per-process guard for local development, in addition to the persisted OTP limits.
const limits = new Map<string, number[]>();
function allow(id: string) {
  const now = Date.now();
  for (const [key, times] of limits)
    if (times[times.length - 1] < now - 900000) limits.delete(key);
  const times = (limits.get(id) ?? []).filter((t) => t > now - 900000);
  if (times.length >= 5) return false;
  limits.set(id, [...times, now]);
  return true;
}
const scope = { purpose: "PASSWORD_RESET", channel: "EMAIL" } as const;
export async function POST(req: NextRequest) {
  if (
    req.headers.get("origin") !== req.nextUrl.origin ||
    req.headers.get("content-type")?.split(";")[0].trim() !== "application/json"
  )
    return fail("Invalid request.", 403);
  if (Number(req.headers.get("content-length")) > 4096)
    return fail("Request too large.", 413);
  try {
    const u = await identify();
    if (!u) return expired();
    const input = await req.json().catch(() => null);
    const action = input?.action;
    if (!["one", "others", "send", "password"].includes(action))
      return fail("Invalid action.");
    const db = getPrisma(),
      userId = u.id;
    const passwordAction = action === "password";
    const mode = passwordAction ? input.mode : null;
    const attempts = "password:" + userId;
    let previous: string | null = null,
      newHash = "";
    if (passwordAction) {
      if (
        typeof input.password !== "string" ||
        !["change", "setup"].includes(mode)
      )
        return fail("Invalid password request.");
      const warning = passwordHint(input.password);
      if (warning) return fail(warning);
      if (!allow(attempts))
        return fail("Too many attempts. Try again in 15 minutes.", 429);
      const before = await db.user.findUnique({
        where: { id: userId },
        select: { passwordHash: true },
      });
      if (!before) return expired();
      previous = before.passwordHash;
      if (mode === "change") {
        if (
          !previous ||
          typeof input.current !== "string" ||
          input.current.length > 128 ||
          !(await verifyPassword(input.current, previous))
        )
          return fail("Your current password is incorrect.");
        if (input.current === input.password)
          return fail("Choose a different password.");
      } else if (
        previous ||
        !u.google ||
        typeof input.code !== "string" ||
        !/^\d{6}$/.test(input.code)
      )
        return fail("Check your setup code.");
      newHash = await hashPassword(input.password);
    }
    const code = String(randomInt(1000000)).padStart(6, "0");
    const mac = (value: string) =>
      createHmac("sha256", u.token)
        .update("burneeys-setup:" + value)
        .digest();
    const filter = { ...scope, userId, destination: u.email };
    const result = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id=${userId} FOR UPDATE`;
      const now = new Date();
      const current = await tx.session.findFirst({
        where: {
          userId,
          sessionToken: u.token,
          expires: { gt: now },
          user: {
            disabledAt: null,
            emailVerified: { not: null },
            email: u.email,
            role: "CUSTOMER",
          },
        },
        select: { user: { select: { passwordHash: true } } },
      });
      if (!current) return expired();
      const others = { userId, sessionToken: { not: u.token } };
      if (action === "one" || action === "others") {
        if (action === "one" && (typeof input.id !== "string" || !input.id))
          return fail("Choose a device.");
        const removed = await tx.session.deleteMany({
          where: { ...others, ...(action === "one" ? { id: input.id } : {}) },
        });
        if (action === "one" && !removed.count)
          return fail("Session unavailable. Refresh and try again.", 409);
        return reply({ ok: true });
      }
      if (action === "send") {
        if (current.user.passwordHash || !u.google)
          return fail("Reload your security settings.", 409);
        const recent = await tx.oTPVerification.findMany({
          where: { ...filter, createdAt: { gt: new Date(+now - 900000) } },
          select: { createdAt: true },
          orderBy: { createdAt: "desc" },
          take: 3,
        });
        if (
          recent.length >= 3 ||
          (recent.length && +now - +recent[0].createdAt < 30000)
        )
          return fail("Wait before requesting another email code.", 429);
        await tx.oTPVerification.updateMany({
          where: { ...filter, consumedAt: null },
          data: { consumedAt: now },
        });
        await tx.oTPVerification.create({
          data: {
            ...filter,
            codeDigest: mac(code).toString("hex"),
            expiresAt: new Date(+now + 300000),
          },
        });
        return reply({ ok: true });
      }
      if (current.user.passwordHash !== previous)
        return fail("Password changed. Refresh the page.", 409);
      if (mode === "setup") {
        const otp = await tx.oTPVerification.findFirst({
          where: {
            ...filter,
            consumedAt: null,
            expiresAt: { gt: now },
            attempts: { lt: 5 },
          },
          orderBy: { createdAt: "desc" },
        });
        if (!otp) return fail("Request a new code.");
        if (
          !timingSafeEqual(mac(input.code), Buffer.from(otp.codeDigest, "hex"))
        ) {
          await tx.oTPVerification.update({
            where: { id: otp.id },
            data: { attempts: { increment: 1 } },
          });
          return fail("Incorrect code.");
        }
      }
      await tx.user.update({
        where: { id: userId },
        select: { id: true },
        data: { passwordHash: newHash },
      });
      await tx.oTPVerification.updateMany({
        where: { ...filter, consumedAt: null },
        data: { consumedAt: now },
      });
      await tx.passwordReset.updateMany({
        where: { userId, consumedAt: null },
        data: { consumedAt: now },
      });
      await tx.session.deleteMany({ where: others });
      return reply({ ok: true });
    });
    if (
      result.ok &&
      action === "send" &&
      (await sendRegistrationEmail(u.email, code, "setup"))
    )
      return fail("Email could not be delivered. Try again later.", 503);
    if (result.ok && passwordAction) limits.delete(attempts);
    return result;
  } catch {
    return unavailable();
  }
}
