import { deviceLabel } from "../../../../lib/auth/device";
import { safePhoto } from "../../../../lib/auth/google";
import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { getPrisma } from "../../../../lib/prisma";
import { verifyPassword } from "../../../../lib/auth/password";
import {
  cookieName,
  currentTokenHash,
  currentUser,
  digest,
} from "../../../../lib/auth/session";

function reply(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
function allowed(req: NextRequest) {
  const origin = req.headers.get("origin");
  return (
    origin === req.nextUrl.origin &&
    req.headers.get("content-type")?.split(";")[0].trim() === "application/json"
  );
}
function result(value: string, expires: Date) {
  const response = reply({ ok: true });
  response.cookies.set(cookieName, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
  return response;
}
function unavailable() {
  return reply({ error: "Account service unavailable. Try again." }, 503);
}
export async function GET() {
  try {
    const user = await currentUser();
    return reply(
      user
        ? {
            email: user.email,
            name: user.name,
            image: safePhoto(user.image),
            google: user.google,
            canLink:
              user.role === "CUSTOMER" &&
              !user.google &&
              process.env.NODE_ENV === "development",
          }
        : { email: null },
    );
  } catch {
    return unavailable();
  }
}
export async function DELETE(req: NextRequest) {
  if (!allowed(req)) return reply({ error: "Invalid request." }, 403);
  try {
    const sessionToken = await currentTokenHash();
    if (sessionToken)
      await getPrisma().session.deleteMany({ where: { sessionToken } });
    return result("", new Date(0));
  } catch {
    return unavailable();
  }
}

// Single-process development limits. Use a shared limiter before deployment.
const attempts = new Map<string, number[]>();
let recent: number[] = [];
let active = 0;
function reserve(key: string) {
  const now = Date.now();
  recent = recent.filter((t) => t > now - 60000);
  if (active >= 2 || recent.length >= 30) return false;
  for (const [id, times] of attempts) {
    const keep = times.filter((t) => t > now - 900000);
    if (keep.length) attempts.set(id, keep);
    else attempts.delete(id);
  }
  const times = attempts.get(key) ?? [];
  if (times.length >= 5) return false;
  attempts.set(key, [...times, now]);
  recent.push(now);
  return true;
}
const dummy = ["scrypt-v1", "0".repeat(32), "0".repeat(64)].join("$");
export async function POST(req: NextRequest) {
  if (!allowed(req)) return reply({ error: "Invalid request." }, 403);
  if (Number(req.headers.get("content-length")) > 8192)
    return reply({ error: "Request too large." }, 413);
  const data = await req.json().catch(() => null);
  const email =
    typeof data?.email === "string" ? data.email.trim().toLowerCase() : "";
  const password = data?.password;
  if (
    !email ||
    email.length > 254 ||
    typeof password !== "string" ||
    !password ||
    password.length > 1024
  )
    return reply({ error: "Enter your email and password." }, 400);
  const key = digest(email);
  if (!reserve(key))
    return reply({ error: "Too many attempts. Try again later." }, 429);
  active++;
  try {
    const db = getPrisma();
    const user = await db.user.findUnique({
      where: { email },
      select: {
        id: true,
        emailVerified: true,
        disabledAt: true,
        passwordHash: true,
      },
    });
    const valid = await verifyPassword(password, user?.passwordHash || dummy);
    if (!valid || !user?.passwordHash || user.disabledAt || !user.emailVerified)
      return reply({ error: "Incorrect email or password." }, 401);
    const old = await currentTokenHash();
    const value = randomBytes(32).toString("base64url");
    const expires = new Date(Date.now() + 7 * 86400000);
    const created = await db.$transaction(async (tx) => {
      // Serialize login with password changes, then recheck the verified password version.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id=${user.id} FOR UPDATE`;
      const current = await tx.user.findUnique({
        where: { id: user.id },
        select: {
          email: true,
          emailVerified: true,
          disabledAt: true,
          passwordHash: true,
        },
      });
      if (
        !current?.emailVerified ||
        current.disabledAt ||
        current.email !== email ||
        current.passwordHash !== user.passwordHash
      )
        return false;
      await tx.session.deleteMany({
        where: {
          OR: [
            { userId: user.id, expires: { lte: new Date() } },
            ...(old ? [{ sessionToken: old }] : []),
          ],
        },
      });
      await tx.session.create({
        data: {
          device: deviceLabel(req.headers.get("user-agent")),
          sessionToken: digest(value),
          expires,
          userId: user.id,
        },
      });
      return true;
    });
    if (!created) return reply({ error: "Incorrect email or password." }, 401);
    attempts.delete(key);
    return result(value, expires);
  } catch {
    return unavailable();
  } finally {
    active--;
  }
}
