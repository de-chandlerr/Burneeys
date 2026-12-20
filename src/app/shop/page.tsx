import { Suspense } from "react";
import ShopAll from "../../components/catalogue/ShopAll";

export const metadata = { title: "Shop All" };

export default function ShopPage() {
  return (
    <Suspense fallback={<p role="status">Loading products…</p>}>
      <ShopAll />
    </Suspense>
  );
}
