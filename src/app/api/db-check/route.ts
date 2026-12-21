import { getPrisma } from "../../../lib/prisma";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new Response(null, { status: 404 });
  }

  const headers = { "Cache-Control": "no-store" };
  try {
    // Check table access even when there are no registered customers.
    await getPrisma().user.findFirst({ select: { id: true } });
    return Response.json({ database: "connected" }, { headers });
  } catch (error) {
    const code = error instanceof Error && "code" in error ? error.code : "unknown";
    console.error("Database check failed. Error code", code);
    return Response.json({ database: "unavailable" }, { status: 503, headers });
  }
}
