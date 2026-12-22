import Storefront from "../components/home/Storefront";
import { Suspense } from "react";
import { readListing } from "../lib/listing";
import Loading from "./shop/loading";
async function HomeContent() {
  return <Storefront {...await readListing()} />;
}
export default function Home() {
  return (
    <Suspense fallback={<Loading />}>
      <HomeContent />
    </Suspense>
  );
}
