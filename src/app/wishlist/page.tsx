import { Suspense } from "react";
import Wishlist from "../../components/shopping/Wishlist";
import { readListing } from "../../lib/listing";
import Loading from "./loading";
export const metadata = { title: "My wishlist" };
async function SavedItems() {
  const { products } = await readListing();
  return <Wishlist products={products} />;
}
export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <SavedItems />
    </Suspense>
  );
}
