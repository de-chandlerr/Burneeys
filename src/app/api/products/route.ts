import { readCatalogue } from "../../../lib/catalogue";

function reply(data: object, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request: Request) {
  const ids = new URL(request.url).searchParams.getAll("id");
  if (ids.length > 1 || (ids.length === 1 && !ids[0].trim())) {
    return reply({ error: "Provide one product ID." }, 400);
  }
  try {
    const products = await readCatalogue(ids[0]);
    if (!products.length && ids.length)
      return reply({ error: "Product not found." }, 404);
    return reply({ currency: "LKR", products });
  } catch {
    return reply({ error: "Product catalogue temporarily unavailable." }, 503);
  }
}
