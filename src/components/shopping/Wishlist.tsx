"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import StoreHeader from "../layout/StoreHeader";
import StoreFooter from "../layout/StoreFooter";
import { useShopping } from "../home/useShopping";
import type { Listing } from "../../lib/listing";
import FeaturedProducts from "../home/FeaturedProducts";
import s from "./Shopping.module.css";
export default function Wishlist({ products }: Pick<Listing, "products">) {
  const shopping = useShopping();
  const header = useRef<{
    showProduct: (name: string, from: HTMLButtonElement) => void;
  }>(null);
  const [sort, setSort] = useState("recent");
  const entries = shopping.saved.flatMap((id) =>
    products.filter((p) => p.id === id),
  );
  if (sort === "name") entries.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "low" || sort === "high")
    entries.sort((a, b) => (a.price - b.price) * (sort === "low" ? 1 : -1));
  const open = (name: string, from: HTMLButtonElement) =>
    header.current?.showProduct(name, from);
  return (
    <>
      <StoreHeader catalogue activeTab={null} shopping={shopping} ref={header} />
      <main className={s.wish}>
        <div className={s.wrap}>
          <nav aria-label="Breadcrumb">
            <Link href="/">Home</Link>　/　<b>Wishlist</b>
          </nav>
          <div className={s.title}>
            <h1>My wishlist</h1>
            <span aria-live="polite">
              {entries.length} {entries.length === 1 ? "item" : "items"}
            </span>
            {!!entries.length && (
              <label>
                Sort by:{" "}
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="recent">Recently saved</option>
                  <option value="low">Price: Low to high</option>
                  <option value="high">Price: High to low</option>
                  <option value="name">Name: A to Z</option>
                </select>
              </label>
            )}
          </div>
        </div>
        {entries.length ? (
          <>
            <FeaturedProducts
              listing={entries}
              compact
              shopping={shopping}
              onView={open}
            />
            <div className={s.wrap}>
              <Link href="/shop">←　Continue shopping</Link>
            </div>
          </>
        ) : (
          <div className={s.empty}>
            <span>♡</span>
            <h2>Your wishlist is empty</h2>
            <p>Tap the heart on a gadget to save it here.</p>
            <Link className={s.primary} href="/shop">
              Explore gadgets →
            </Link>
          </div>
        )}
      </main>
      <StoreFooter onOpen={open} />
    </>
  );
}
