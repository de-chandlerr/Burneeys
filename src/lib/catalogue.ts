import { getPrisma } from "./prisma";

export async function readStoreCatalogue(id?: string) {
  const rows = await getPrisma().product.findMany({
    where: { id, visible: true, variants: { some: { active: true } } },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: {
      id: true,
      title: true,
      description: true,
      intro: true,
      headline: true,
      isNew: true,
      bestSeller: true,
      warranty: true,
      videoUrl: true,
      categories: {
        orderBy: [{ category: { position: "asc" } }, { categoryId: "asc" }],
        select: { category: { select: { id: true, name: true } } },
      },
      images: {
        orderBy: { position: "asc" },
        select: { source: true, alt: true },
      },
      specifications: {
        orderBy: [{ position: "asc" }, { label: "asc" }],
        select: { label: true, value: true },
      },
      variants: {
        where: { active: true },
        orderBy: [{ position: "asc" }, { id: "asc" }],
        select: {
          finish: true,
          price: true,
          salePrice: true,
          saleStart: true,
          saleEnd: true,
          stock: true,
          lowStockThreshold: true,
        },
      },
    },
  });
  const now = Date.now();
  return rows.map(({ categories, variants, ...product }) => ({
    ...product,
    categories: categories.map(({ category }) => category),
    inStock: variants.some((v) => v.stock > 0),
    variants: variants.map((v) => {
      // Sale windows include their start and exclude their end.
      const sale =
        v.salePrice !== null &&
        (!v.saleStart || v.saleStart.getTime() <= now) &&
        (!v.saleEnd || now < v.saleEnd.getTime())
          ? v.salePrice
          : null;
      return {
        finish: v.finish,
        units: v.stock,
        regularPrice: v.price.toNumber(),
        price: (sale ?? v.price).toNumber(),
        onSale: sale !== null,
        inStock: v.stock > 0,
        lowStock: v.stock > 0 && v.stock <= v.lowStockThreshold,
      };
    }),
  }));
}

// Keep inventory counts out of the public JSON API.
export async function readCatalogue(id?: string) {
  const rows = await readStoreCatalogue(id);
  return rows.map((p) => ({
    ...p,
    variants: p.variants.map((v) => ({
      finish: v.finish,
      regularPrice: v.regularPrice,
      price: v.price,
      onSale: v.onSale,
      inStock: v.inStock,
      lowStock: v.lowStock,
    })),
  }));
}
export type CatalogueProduct = Awaited<
  ReturnType<typeof readStoreCatalogue>
>[number];
