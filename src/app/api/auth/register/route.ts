import { sendRegistrationEmail } from "../../../../lib/auth/registration-email";
import {
  randomInt,
  randomUUID,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { getPrisma } from "../../../../lib/prisma";
import { hashPassword } from "../../../../lib/auth/password";
import { passwordHint } from "../../../../lib/auth/policy";

type Pending = {
  email: string;
  phone: string;
  passwordHash: string;
  digest: Buffer;
  expires: number;
  sending: boolean;
  attempts: number;
};

// Local sample signups only. A restart discards incomplete challenges.
const pending = new Map<string, Pending>();
let starts = 0;
let reset = 0;
function reply(data: Record<string, unknown>, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
function fail(error: string, status = 400) {
  return reply({ error }, status);
}

// Development server only. Never persist or return the OTP itself.
const secret = randomBytes(32);
const limits = new Map<
  string,
  { next: number; until: number; count: number }
>();
function digest(id: string, code: string) {
  return createHmac("sha256", secret)
    .update(id + "|" + code)
    .digest();
}
function reserve(email: string) {
  const now = Date.now();
  for (const [k, v] of limits) if (v.until <= now) limits.delete(k);
  const limit = limits.get(email) ?? { next: 0, until: now + 900000, count: 0 };
  if (now < limit.next)
    return fail("Wait 30 seconds before requesting another code.", 429);
  if (limit.count >= 5)
    return fail("Email limit reached. Try again in 15 minutes.", 429);
  limit.count++;
  limit.next = now + 30000;
  limits.set(email, limit);
}
async function issue(id: string, row: Pending) {
  row.sending = true;
  try {
    let code: string;
    do {
      code = randomInt(1000000).toString().padStart(6, "0");
    } while (row.digest.equals(digest(id, code)));
    const error = await sendRegistrationEmail(row.email, code);
    if (error) return fail(error, 502);
    for (const [key, old] of pending)
      if (old.email === row.email) pending.delete(key);
    row.digest = digest(id, code);
    row.expires = Date.now() + 300000;
    pending.set(id, row);
    return reply({ id });
  } catch {
    return fail(
      "Could not send email. Check your connection and try again.",
      502,
    );
  } finally {
    row.sending = false;
  }
}
export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development")
    return new Response(null, { status: 404 });
  const host = new URL(req.url).hostname;
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(host) ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Local testing only.", 403);
  if (
    req.headers.get("content-type")?.split(";")[0] !== "application/json" ||
    Number(req.headers.get("content-length")) > 4096
  )
    return fail("Invalid request.");
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Invalid request.");
  const now = Date.now();
  for (const [key, item] of pending)
    if (!item.sending && item.expires <= now) pending.delete(key);
  try {
    if (body.action === "start") {
      if (
        body.channel !== "Email" ||
        typeof body.email !== "string" ||
        typeof body.phone !== "string" ||
        typeof body.password !== "string"
      )
        return fail("Enter your details.");
      const email = body.email.trim().toLowerCase();
      const phone = body.phone
        .replace(/[\s()-]/g, "")
        .replace(/^(?:0|94)(?=7\d{8}$)/, "+94");
      if (
        email.length > 254 ||
        !/^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$/.test(email)
      )
        return fail("Enter a valid email address.");
      if (!/^\+947\d{8}$/.test(phone))
        return fail("Use a Sri Lankan mobile number, e.g. 077 000 0000.");
      const warning = passwordHint(body.password);
      if (warning) return fail(warning);
      if (now >= reset) {
        starts = 0;
        reset = now + 60000;
      }
      if (++starts > 10)
        return fail("Please wait one minute and try again.", 429);
      if (
        await getPrisma().user.findFirst({
          where: { OR: [{ email }, { phone }] },
          select: { id: true },
        })
      )
        return fail(
          "Email or mobile already registered. Try different details.",
          409,
        );
      const limited = reserve(email);
      if (limited) return limited;
      const passwordHash = await hashPassword(body.password);
      return issue(randomUUID(), {
        email,
        phone,
        passwordHash,
        digest: Buffer.alloc(0),
        expires: Date.now() + 300000,
        sending: false,
        attempts: 0,
      });
    }
    const row = pending.get(body.id);
    if (!row) return fail("Code expired. Go back and start again.", 410);
    if (row.sending) return fail("Another request is in progress.", 429);
    if (body.action === "resend") {
      const limited = reserve(row.email);
      if (limited) return limited;
      return issue(body.id, row);
    }
    if (body.action !== "verify") return fail("Invalid request.");
    if (
      typeof body.code !== "string" ||
      !/^\d{6}$/.test(body.code) ||
      !timingSafeEqual(digest(body.id, body.code), row.digest)
    ) {
      if (++row.attempts >= 5) {
        pending.delete(body.id);
        return fail("Too many attempts. Go back and start again.", 410);
      }
      return fail("Wrong code. Try again.");
    }
    pending.delete(body.id);
    // The email challenge does not establish phone ownership.
    await getPrisma().user.create({
      data: {
        email: row.email,
        emailVerified: new Date(),
        phone: row.phone,
        passwordHash: row.passwordHash,
        role: "CUSTOMER",
      },
      select: { id: true },
    });
    return reply({ created: true }, 201);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002")
      return fail(
        "Email or mobile already registered. Go back to change it.",
        409,
      );
    return fail("Registration unavailable. Go back and try again.", 503);
  }
}
