import { notFound } from "next/navigation";
import { products } from "../../../components/home/products";
import ProductDetails from "../../../components/product/ProductDetails";

type Props = { params: Promise<{ id: string }> };
export function generateStaticParams() {
  return products.map(({ id }) => ({ id }));
}
async function lookup(params: Props["params"]) {
  const { id } = await params;
  return products.find((p) => p.id === id) ?? notFound();
}
export async function generateMetadata({ params }: Props) {
  return { title: (await lookup(params)).title };
}
export default async function ProductPage({ params }: Props) {
  const item = await lookup(params);
  return <ProductDetails key={item.id} item={item} />;
}
