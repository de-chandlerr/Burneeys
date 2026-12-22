import { readListing } from "../../lib/listing";
async function ShopContent() {
  return <ShopAll {...await readListing()} />;
}
import Loading from "./loading";
import { Suspense } from "react";
import ShopAll from "../../components/catalogue/ShopAll";

export const metadata = { title: "Shop All" };

export default function ShopPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ShopContent />
    </Suspense>
  );
}
