import { readStoreCatalogue } from "./catalogue";
import { getPrisma } from "./prisma";
import { connection } from "next/server";

export async function readListing() {
  await connection();
  const [rows, groups] = await Promise.all([
    readStoreCatalogue(),
    getPrisma().category.findMany({
      select: { name: true },
      orderBy: [{ position: "asc" }, { id: "asc" }],
    }),
  ]);
  const products = rows.map((p) => {
    const options = p.inStock
      ? p.variants.filter((v) => v.inStock)
      : p.variants;
    const selected = options.reduce((a, b) => (b.price < a.price ? b : a));
    return {
      id: p.id,
      variants: p.variants,
      cover: p.images[0]?.source,
      title: p.title,
      lines: p.headline.length ? p.headline : [p.title],
      groups: p.categories.map((c) => c.name),
      inStock: p.inStock,
      finish: selected.finish,
      price: selected.price,
      regularPrice: selected.regularPrice,
    };
  });
  return {
    products,
    categories: groups
      .map((c) => c.name)
      .filter((name) => products.some((p) => p.groups.includes(name))),
  };
}
export type Listing = Awaited<ReturnType<typeof readListing>>;
