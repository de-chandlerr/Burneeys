import { after } from "next/server";
import {
  randomBytes,
  randomInt,
  createHmac,
  timingSafeEqual,
} from "node:crypto";
import { getPrisma } from "../../../../lib/prisma";
import { sendRegistrationEmail } from "../../../../lib/auth/registration-email";
import { hashPassword, verifyPassword } from "../../../../lib/auth/password";
import { passwordHint } from "../../../../lib/auth/policy";
import { digest } from "../../../../lib/auth/session";

// Local development only. Restarting Next.js discards outstanding OTPs.
const secret = randomBytes(32);
const mac = (id: string, code: string) =>
  createHmac("sha256", secret)
    .update(id + ":" + code)
    .digest();
type Challenge = {
  email: string;
  expires: number;
  hash: Buffer;
  userId?: string;
  version?: string;
};
const pending = new Map<string, Challenge>();
const limits = new Map<string, { sends: number[]; errors: number[] }>();
let requests: number[] = [];
const minute = 60000;
function reply(body: object, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
const fail = (error: string, status = 400) => reply({ error }, status);
const limited = () => fail("Too many requests. Try again later.", 429);
const expired = () => fail("Expired or already used. Start again.", 410);
function allowance(email: string, now: number) {
  for (const [key, row] of limits) {
    row.sends = row.sends.filter((t) => t > now - 15 * minute);
    row.errors = row.errors.filter((t) => t > now - 15 * minute);
    if (!row.sends.length && !row.errors.length) limits.delete(key);
  }
  const row = limits.get(email) ?? { sends: [], errors: [] };
  limits.set(email, row);
  return row;
}
function issue(email: string, now: number) {
  const row = allowance(email, now);
  if (row.errors.length >= 5 || row.sends.length >= 4) return limited();
  if (now - (row.sends.at(-1) ?? 0) < 30000)
    return fail("Wait 30 seconds before requesting another code.", 429);
  row.sends.push(now);
  for (const [key, item] of pending)
    if (item.email === email) pending.delete(key);
  const id = randomBytes(24).toString("hex");
  const code = String(randomInt(1000000)).padStart(6, "0");
  const item: Challenge = {
    email,
    hash: mac(id, code),
    expires: now + 5 * minute,
  };
  pending.set(id, item);
  // Keep delivery and account lookups out of the public response.
  after(async () => {
    try {
      const user = await getPrisma().user.findUnique({
        where: { email },
        select: {
          id: true,
          emailVerified: true,
          passwordHash: true,
          disabledAt: true,
        },
      });
      if (
        !user?.emailVerified ||
        user.disabledAt ||
        !user.passwordHash ||
        pending.get(id) !== item
      )
        return;
      item.userId = user.id;
      item.version = digest(user.passwordHash);
      const error = await sendRegistrationEmail(email, code, "recovery");
      if (error) console.warn("Recovery delivery:", error);
    } catch {
      console.warn(
        "Recovery unavailable. Check the database and email configuration.",
      );
    }
  });
  return reply({ id });
}
async function finish(token: unknown, password: unknown) {
  if (typeof token !== "string" || !/^[\w-]{43}$/.test(token)) return expired();
  if (typeof password !== "string") return fail("Enter a new password.");
  const warning = passwordHint(password);
  if (warning) return fail(warning);
  const db = getPrisma();
  const grant = await db.passwordReset.findUnique({
    where: { tokenHash: digest(token) },
    include: {
      user: {
        select: { passwordHash: true, disabledAt: true, emailVerified: true },
      },
    },
  });
  if (
    !grant ||
    grant.consumedAt ||
    grant.expiresAt <= new Date() ||
    !grant.user.passwordHash ||
    grant.user.disabledAt ||
    !grant.user.emailVerified
  )
    return expired();
  if (await verifyPassword(password, grant.user.passwordHash))
    return fail("Choose a different password.");
  const passwordHash = await hashPassword(password);
  const userId = grant.userId;
  const ok = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id=${userId} FOR UPDATE`;
    const now = new Date();
    const used = await tx.passwordReset.updateMany({
      where: { id: grant.id, consumedAt: null, expiresAt: { gt: now } },
      data: { consumedAt: now },
    });
    if (!used.count) return false;
    await tx.user.update({
      where: {
        id: userId,
        disabledAt: null,
        emailVerified: { not: null },
        passwordHash: grant.user.passwordHash,
      },
      data: { passwordHash },
    });
    await tx.passwordReset.updateMany({
      where: { userId, consumedAt: null },
      data: { consumedAt: now },
    });
    await tx.session.deleteMany({ where: { userId } });
    return true;
  });
  return ok ? reply({ changed: true }) : expired();
}
export async function POST(req: Request) {
  const url = new URL(req.url);
  if (
    process.env.NODE_ENV !== "development" ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  )
    return new Response(null, { status: 404 });
  if (
    req.headers.get("origin") !== url.origin ||
    req.headers.get("content-type")?.split(";")[0] !== "application/json" ||
    Number(req.headers.get("content-length")) > 4096
  )
    return fail("Invalid request.", 403);
  const now = Date.now();
  requests = requests.filter((t) => t > now - minute);
  if (requests.length >= 60) return limited();
  requests.push(now);
  for (const [id, row] of pending) if (row.expires <= now) pending.delete(id);
  try {
    const data = await req.json().catch(() => null);
    if (data?.action === "finish")
      return await finish(data.token, data.password);
    if (data?.action === "start") {
      const email =
        typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
      if (
        email.length > 254 ||
        !/^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$/.test(email)
      )
        return fail("Enter a valid email address.");
      return issue(email, now);
    }
    const item = pending.get(data?.id);
    if (!item) return expired();
    if (data.action === "resend") return issue(item.email, now);
    if (
      data.action !== "verify" ||
      typeof data.code !== "string" ||
      !/^\d{6}$/.test(data.code)
    )
      return fail("Enter six digits.");
    const row = allowance(item.email, now);
    if (row.errors.length >= 5) return limited();
    if (!timingSafeEqual(item.hash, mac(data.id, data.code)) || !item.userId) {
      row.errors.push(now);
      if (row.errors.length >= 5) {
        pending.delete(data.id);
        return limited();
      }
      return fail("Wrong code. Try again.");
    }
    pending.delete(data.id);
    const token = randomBytes(32).toString("base64url");
    const userId = item.userId;
    const created = await getPrisma().$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id=${userId} FOR UPDATE`;
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: {
          email: true,
          emailVerified: true,
          disabledAt: true,
          passwordHash: true,
        },
      });
      if (
        !user?.passwordHash ||
        user.disabledAt ||
        !user.emailVerified ||
        user.email !== item.email ||
        digest(user.passwordHash) !== item.version ||
        item.expires <= Date.now()
      )
        return false;
      await tx.passwordReset.updateMany({
        where: { userId, consumedAt: null },
        data: { consumedAt: new Date() },
      });
      await tx.passwordReset.create({
        data: {
          userId,
          tokenHash: digest(token),
          expiresAt: new Date(Date.now() + 10 * minute),
        },
      });
      return true;
    });
    return created ? reply({ token }) : expired();
  } catch {
    return fail("Password recovery unavailable. Try again.", 503);
  }
}
