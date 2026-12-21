import "server-only";
import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import { getPrisma } from "../prisma";

export const cookieName =
  process.env.NODE_ENV === "production"
    ? "__Host-burneeys"
    : "burneeys_session";
export function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
export async function currentTokenHash() {
  const value = (await cookies()).get(cookieName)?.value;
  return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? digest(value) : null;
}
export async function currentUser() {
  const sessionToken = await currentTokenHash();
  if (!sessionToken) return null;
  const session = await getPrisma().session.findUnique({
    where: { sessionToken },
    select: {
      expires: true,
      user: {
        select: {
          id: true,
          email: true,
          emailVerified: true,
          disabledAt: true,
          role: true,
          name: true,
          image: true,
          accounts: {
            where: { provider: "google" },
            select: { id: true },
            take: 1,
          },
        },
      },
    },
  });
  if (
    !session ||
    session.expires <= new Date() ||
    session.user.disabledAt ||
    !session.user.emailVerified ||
    !session.user.email
  )
    return null;
  const { id, email, role } = session.user;
  return {
    id,
    email,
    role,
    name: session.user.name,
    image: session.user.image,
    google: session.user.accounts.length > 0,
  };
}
