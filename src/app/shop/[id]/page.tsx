import { cache, Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { readStoreCatalogue } from "../../../lib/catalogue";
import ProductDetails from "../../../components/product/ProductDetails";
import Loading from "./loading";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ finish?: string | string[] }>;
};
const catalogue = cache(async () => {
  await connection();
  return readStoreCatalogue();
});
async function lookup(params: Props["params"]) {
  const { id } = await params;
  const rows = await catalogue();
  const item = rows.find((p) => p.id === id) ?? notFound();
  return { item, related: rows.filter((p) => p.id !== id).slice(0, 2) };
}
export async function generateMetadata({ params }: Props) {
  const { item } = await lookup(params);
  return { title: item.title, description: item.description };
}
async function Content({ params, searchParams }: Props) {
  const { item, related } = await lookup(params);
  const { finish } = await searchParams;
  const selected =
    item.variants.find((v) => v.finish === finish) ??
    item.variants.find((v) => v.inStock) ??
    item.variants[0];
  return (
    <ProductDetails
      key={item.id + ":" + selected.finish}
      item={item}
      related={related}
      initialFinish={selected.finish}
    />
  );
}
export default function ProductPage(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  );
}
