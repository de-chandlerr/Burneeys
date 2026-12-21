import type { NextRequest } from "next/server";
import {
  currentUser,
  currentTokenHash,
  digest,
} from "../../../lib/auth/session";
import { getPrisma } from "../../../lib/prisma";
import { apply, validEdit, type Edit } from "../../../lib/shopping";

const reply = (data: object, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const denied = () =>
  reply({ error: "Account changed. Refresh your shopping list." }, 409);
const unavailable = () => reply({ error: "Shopping sync unavailable." }, 503);
const select = {
  cartItems: {
    orderBy: { position: "asc" },
    select: { productId: true, finish: true, quantity: true },
  },
  wishlistItems: { orderBy: { position: "asc" }, select: { productId: true } },
} as const;
function selection(user: {
  cartItems: { productId: string; finish: string; quantity: number }[];
  wishlistItems: { productId: string }[];
}) {
  return {
    lines: user.cartItems.map(({ productId: id, finish, quantity }) => ({
      id,
      finish,
      quantity,
    })),
    saved: user.wishlistItems.map((x) => x.productId),
  };
}
const owner = (id: string) => digest("shopping:" + id);
export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return reply({ owner: null });
    const row = await getPrisma().user.findUnique({
      where: { id: user.id },
      select,
    });
    if (!row) return denied();
    return reply({ owner: owner(user.id), ...selection(row) });
  } catch {
    return unavailable();
  }
}

export async function POST(req: NextRequest) {
  if (
    req.headers.get("origin") !== req.nextUrl.origin ||
    req.headers.get("content-type")?.split(";")[0].trim() !== "application/json"
  )
    return reply({ error: "Invalid request." }, 403);
  if (Number(req.headers.get("content-length")) > 32768)
    return reply({ error: "Request too large." }, 413);
  const data = await req.json().catch(() => null);
  if (!validEdit(data?.edit))
    return reply({ error: "Invalid shopping item." }, 400);
  const edit: Edit = data.edit;
  try {
    const user = await currentUser(),
      token = await currentTokenHash();
    if (!user || !token || owner(user.id) !== data.owner) return denied();
    const userId = user.id;
    return await getPrisma().$transaction(async (tx) => {
      // Serialize edits from different tabs and devices for this account.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id=${userId} FOR UPDATE`;
      const row = await tx.user.findFirst({
        where: {
          id: userId,
          disabledAt: null,
          sessions: {
            some: { sessionToken: token, expires: { gt: new Date() } },
          },
        },
        select,
      });
      if (!row) return denied();
      const before = selection(row);
      if (edit.kind === "import") {
        const claim = await tx.shoppingImport.createMany({
          data: [{ id: edit.batch, userId }],
          skipDuplicates: true,
        });
        if (!claim.count) return reply({ owner: data.owner, ...before });
      }
      const next = apply(before, edit);
      if (next.lines !== before.lines) {
        await tx.cartItem.deleteMany({ where: { userId } });
        if (next.lines.length)
          await tx.cartItem.createMany({
            data: next.lines.map(
              ({ id: productId, quantity, finish }, position) => ({
                userId,
                productId,
                quantity,
                finish,
                position,
              }),
            ),
          });
      }
      if (next.saved !== before.saved) {
        await tx.wishlistItem.deleteMany({ where: { userId } });
        if (next.saved.length)
          await tx.wishlistItem.createMany({
            data: next.saved.map((productId, position) => ({
              userId,
              productId,
              position,
            })),
          });
      }
      return reply({ owner: data.owner, ...next });
    });
  } catch (e) {
    return e instanceof RangeError
      ? reply({ error: "Quantity too large." }, 400)
      : unavailable();
  }
}
