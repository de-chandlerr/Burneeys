import { deviceLabel } from "../../../../../lib/auth/device";
import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import {
  origin,
  identity,
  flowCookie,
  cookieOptions,
} from "../../../../../lib/auth/google";
import {
  currentTokenHash,
  currentUser,
  cookieName,
  digest,
} from "../../../../../lib/auth/session";
import { getPrisma } from "../../../../../lib/prisma";

function finish(path: string) {
  const res = NextResponse.redirect(origin + path, 303);
  res.cookies.set(flowCookie, "", { ...cookieOptions, maxAge: 0 });
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
export async function GET(req: NextRequest) {
  if (process.env.NODE_ENV !== "development" || req.nextUrl.origin !== origin)
    return new Response(null, { status: 404 });
  const params = req.nextUrl.searchParams;
  if (params.has("error")) return finish("/auth?google=cancel");
  try {
    const user = await currentUser();
    const old = user ? await currentTokenHash() : null;
    const profile = await identity(
      req.cookies.get(flowCookie)?.value ?? "",
      params,
      old,
    );
    const account = { provider: "google", providerAccountId: profile.sub };
    const value = randomBytes(32).toString("base64url");
    const expires = new Date(Date.now() + 7 * 86400000);
    const status = await getPrisma().$transaction(async (tx) => {
      const known = await tx.account.findUnique({
        where: { provider_providerAccountId: account },
        select: { userId: true },
      });
      if (
        user &&
        (!old ||
          user.email !== profile.email ||
          (known && known.userId !== user.id))
      )
        return "mismatch";
      let userId = user?.id ?? known?.userId;
      if (!userId) {
        const existing = await tx.user.findUnique({
          where: { email: profile.email },
          select: { id: true },
        });
        if (existing) return "existing";
        const created = await tx.user.create({
          data: {
            email: profile.email,
            emailVerified: new Date(),
            name: profile.name,
            image: profile.image,
            role: "CUSTOMER",
            accounts: { create: { ...account, type: "oidc" } },
          },
          select: { id: true },
        });
        userId = created.id;
      } else {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id=${userId} FOR UPDATE`;
        const current = await tx.user.findUnique({
          where: { id: userId },
          select: {
            email: true,
            emailVerified: true,
            disabledAt: true,
            name: true,
            role: true,
            accounts: {
              where: { provider: "google" },
              select: { providerAccountId: true },
            },
          },
        });
        if (
          !current?.emailVerified ||
          current.disabledAt ||
          current.email !== profile.email ||
          current.role !== "CUSTOMER" ||
          current.accounts.some((a) => a.providerAccountId !== profile.sub)
        )
          return "mismatch";
        if (old) {
          const removed = await tx.session.deleteMany({
            where: { userId, sessionToken: old, expires: { gt: new Date() } },
          });
          if (!removed.count) return "retry";
          if (!known)
            await tx.account.create({
              data: { ...account, type: "oidc", userId },
            });
        } else if (!known || !current.accounts.length) return "retry";
        await tx.user.update({
          where: { id: userId },
          data: {
            name: current.name || profile.name,
            image: profile.image ?? undefined,
          },
        });
      }
      await tx.session.deleteMany({
        where: { userId, expires: { lte: new Date() } },
      });
      await tx.session.create({
        data: {
          device: deviceLabel(req.headers.get("user-agent")),
          userId,
          sessionToken: digest(value),
          expires,
        },
      });
      return "ok";
    });
    if (status !== "ok") return finish("/auth?google=" + status);
    const res = finish(user ? "/auth?google=linked" : "/");
    res.cookies.set(cookieName, value, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      expires,
    });
    return res;
  } catch {
    return finish("/auth?google=retry");
  }
}
