import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "../../../../lib/auth/session";
import { getPrisma } from "../../../../lib/prisma";
import { parseAddress } from "../../../../lib/delivery";

const select = {
  id: true,
  label: true,
  recipientName: true,
  phone: true,
  line1: true,
  line2: true,
  city: true,
  district: true,
  province: true,
  postalCode: true,
  isDefault: true,
  updatedAt: true,
} as const;
const query = (userId: string) => ({
  where: { userId },
  select,
  orderBy: [
    { isDefault: "desc" as const },
    { createdAt: "asc" as const },
    { id: "asc" as const },
  ],
});
function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
const fail = (error: string, status = 400) => reply({ error }, status);
const denied = () => fail("Please sign in again.", 401);
export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return denied();
    const addresses = await getPrisma().address.findMany(query(user.id));
    return reply({ addresses });
  } catch {
    return fail("Could not load addresses. Please try again.", 503);
  }
}
export async function POST(req: NextRequest) {
  if (
    req.headers.get("origin") !== req.nextUrl.origin ||
    req.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    return fail("Invalid request.", 403);
  try {
    const user = await currentUser();
    if (!user) return denied();
    const body = await req.json().catch(() => null);
    if (!body || !["create", "edit", "default", "delete"].includes(body.action))
      return fail("Invalid address action.");
    const { action, id } = body;
    const userId = user.id;
    const result = await getPrisma().$transaction(async (tx) => {
      // Serialize changes to this customer's default, including two simultaneous first saves.
      const owner = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "User" WHERE "id" = ${userId} AND "disabledAt" IS NULL FOR UPDATE`;
      if (!owner.length) return null;
      const existing = await tx.address.findMany(query(userId));
      const target = existing.find((row) => row.id === id);
      if (
        action !== "create" &&
        (!target || target.updatedAt.toISOString() !== body.version)
      )
        return {
          error: "This address changed. Reload the page and try again.",
          status: 409,
        };
      if (action === "delete") {
        await tx.address.deleteMany({ where: { id, userId } });
      } else if (action === "default") {
        await tx.address.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
        await tx.address.updateMany({
          where: { userId, id },
          data: { isDefault: true },
        });
      } else {
        const parsed = parseAddress(body);
        if (!parsed.data) return { error: parsed.error, status: 400 };
        const isDefault =
          existing.length === 0 ||
          body.isDefault === true ||
          (action === "edit" && target?.isDefault === true);
        if (isDefault)
          await tx.address.updateMany({
            where: { userId, isDefault: true },
            data: { isDefault: false },
          });
        if (action === "create")
          await tx.address.create({
            data: { ...parsed.data, userId, isDefault },
          });
        else
          await tx.address.updateMany({
            where: { userId, id },
            data: { ...parsed.data, isDefault },
          });
      }
      const rows = await tx.address.findMany(query(userId));
      if (rows.length && !rows[0].isDefault) {
        rows[0] = await tx.address.update({
          where: { id: rows[0].id, userId },
          data: { isDefault: true },
          select,
        });
      }
      return { addresses: rows };
    });
    if (!result) return denied();
    if ("addresses" in result) return reply({ addresses: result.addresses });
    return fail(result.error, result.status);
  } catch {
    return fail("Could not update your addresses. Refresh and try again.", 503);
  }
}
