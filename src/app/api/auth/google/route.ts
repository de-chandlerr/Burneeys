import { NextResponse } from "next/server";
import {
  begin,
  origin,
  flowCookie,
  cookieOptions,
} from "../../../../lib/auth/google";
import { currentTokenHash, currentUser } from "../../../../lib/auth/session";

export async function POST(req: Request) {
  if (
    process.env.NODE_ENV !== "development" ||
    req.headers.get("origin") !== origin ||
    new URL(req.url).origin !== origin
  )
    return new Response(null, { status: 403 });
  try {
    const link = new URL(req.url).searchParams.get("intent") === "link";
    const user = await currentUser();
    if (link !== Boolean(user))
      return NextResponse.redirect(origin + "/auth?google=retry", 303);
    const { url, ticket } = await begin(link ? await currentTokenHash() : null);
    const res = NextResponse.redirect(url, 303);
    res.cookies.set(flowCookie, ticket, { ...cookieOptions, maxAge: 600 });
    res.headers.set("Cache-Control", "no-store");
    return res;
  } catch {
    return NextResponse.redirect(origin + "/auth?google=config", 303);
  }
}
