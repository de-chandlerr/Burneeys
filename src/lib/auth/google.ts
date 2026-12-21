import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { SignJWT, jwtVerify, createRemoteJWKSet } from "jose";

export const origin = "http://localhost:3000";
export const redirectUri = origin + "/api/auth/callback/google";
export const flowCookie = "burneeys_google_flow";
export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  path: "/api/auth/callback/google",
} as const;
const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const random = () => randomBytes(32).toString("base64url");

function config() {
  const id = process.env.AUTH_GOOGLE_ID?.trim();
  const secret = process.env.AUTH_GOOGLE_SECRET?.trim();
  if (!id || !secret) throw Error("Missing OAuth settings");
  const key = createHash("sha256")
    .update("burneeys-google-flow:" + secret)
    .digest();
  return { id, secret, key };
}

export async function begin(linkSession: string | null) {
  const { id, key } = config();
  const verifier = random(),
    state = random(),
    nonce = random();
  const ticket = await new SignJWT({ verifier, state, nonce, linkSession })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("burneeys")
    .setAudience("google-flow")
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(key);
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: id,
    redirect_uri: redirectUri,
    scope: "openid email profile",
    response_type: "code",
    state,
    nonce,
    code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    prompt: "select_account",
  }).toString();
  return { url, ticket };
}

export function safePhoto(value: unknown) {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      /^lh[0-9]+\.googleusercontent\.com$/.test(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port
      ? url.href
      : null;
  } catch {
    return null;
  }
}
export async function identity(
  ticket: string,
  params: URLSearchParams,
  session: string | null,
) {
  const { id, secret, key } = config();
  const { payload: flow } = await jwtVerify(ticket, key, {
    algorithms: ["HS256"],
    issuer: "burneeys",
    audience: "google-flow",
    requiredClaims: ["exp"],
  });
  const code = params.get("code");
  if (
    !code ||
    params.get("state") !== flow.state ||
    flow.linkSession !== session ||
    typeof flow.verifier !== "string" ||
    typeof flow.nonce !== "string"
  )
    throw Error("Invalid flow");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    body: new URLSearchParams({
      client_id: id,
      client_secret: secret,
      code,
      code_verifier: flow.verifier,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    }),
  });
  if (!response.ok) throw Error("Exchange failed");
  const { id_token } = await response.json();
  const { payload: p } = await jwtVerify(id_token, keys, {
    algorithms: ["RS256"],
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: id,
    requiredClaims: ["exp", "iat", "sub", "nonce"],
    maxTokenAge: "10m",
    clockTolerance: 10,
  });
  if (
    p.nonce !== flow.nonce ||
    p.aud !== id ||
    (p.azp !== undefined && p.azp !== id) ||
    !p.sub ||
    p.email_verified !== true ||
    typeof p.email !== "string" ||
    !p.email.includes("@") ||
    p.email.length > 254
  )
    throw Error("Invalid identity");
  return {
    sub: p.sub,
    email: p.email.trim().toLowerCase(),
    name:
      typeof p.name === "string" ? p.name.trim().slice(0, 100) || null : null,
    image: safePhoto(p.picture),
  };
}
