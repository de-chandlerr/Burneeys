"use client";
import StoreFooter from "../layout/StoreFooter";
import InsideGadget from "./InsideGadget";
import { useRef, useState, useEffect } from "react";
import { useShopping } from "./useShopping";
import FeaturedProducts from "./FeaturedProducts";
import StoreHeader from "../layout/StoreHeader";
import type { Listing } from "../../lib/listing";
import Gadget from "./Gadget";
import CategoryCards from "./CategoryCards";
import s from "./Carousel.module.css";

export default function Storefront({ products, categories }: Listing) {
  const shopping = useShopping();
  const header = useRef<{
    showProduct: (name: string, from: HTMLButtonElement) => void;
  }>(null);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const [holding, setHolding] = useState(false);
  const [index, setIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [hidden, setHidden] = useState(false);
  const item = products[index % products.length];
  const stopped = reducedMotion || hidden;
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const preference = () => setReducedMotion(media.matches);
    const visibility = () => setHidden(document.hidden);
    const sync = setTimeout(() => {
      preference();
      visibility();
    }, 0);
    media.addEventListener("change", preference);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      clearTimeout(sync);
      media.removeEventListener("change", preference);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    if (stopped || holding || products.length < 2) return;
    const timer = setTimeout(
      () => setIndex((i) => (i + 1) % products.length),
      6000,
    );
    return () => clearTimeout(timer);
  }, [index, stopped, holding, products.length]);
  function select(n: number) {
    setIndex((n + products.length) % products.length);
  }
  return (
    <>
      <StoreHeader shopping={shopping} ref={header} />
      <main className="min-h-screen bg-background">
        {item ? (
          <section
            className={s.hero}
            aria-label="Featured gadgets"
            aria-roledescription="carousel"
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                select(index + (e.key === "ArrowLeft" ? -1 : 1));
              }
            }}

            onPointerDown={(e) => {
              if (
                !e.isPrimary ||
                e.button !== 0 ||
                (e.target as Element).closest("button")
              )
                return;
              e.currentTarget.setPointerCapture(e.pointerId);
              start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
              setHolding(true);
            }}
            onLostPointerCapture={(e) => {
              if (start.current?.id === e.pointerId) {
                start.current = null;
                setHolding(false);
              }
            }}
            onPointerUp={(e) => {
              const origin = start.current;
              if (!origin || origin.id !== e.pointerId) return;
              start.current = null;
              setHolding(false);
              const dx = e.clientX - origin.x,
                dy = e.clientY - origin.y;
              if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.35)
                select(index + (dx < 0 ? 1 : -1));
            }}
          >
            <div className={s.content}>
              <div className={s.copy}>
                <div aria-live={stopped ? "polite" : "off"} aria-atomic="true">
                  <div key={item.id} className={s.intro}>
                    <p>{item.title}</p>
                    <h1>
                      {item.lines[0]}
                      <br />
                      {item.lines[1]}
                    </h1>
                  </div>
                </div>
              </div>
              <div className={s.stage}>
                <div
                  className={s.waves}
                  style={{ animationPlayState: stopped ? "paused" : "running" }}
                />
                <div key={item.id} className={s.art}>
                  <Gadget id={item.id} paused={stopped} />
                </div>
              </div>
            </div>
            <div className={s.controls}>
              <button
                aria-label="Previous slide"
                onClick={() => select(index - 1)}
              >
                ←
              </button>

              <button aria-label="Next slide" onClick={() => select(index + 1)}>
                →
              </button>
            </div>
          </section>
        ) : (
          <p
            role="status"
            style={{ padding: "4rem 1rem", textAlign: "center" }}
          >
            No products available right now.
          </p>
        )}
        {categories.length > 0 && (
          <CategoryCards
            categories={categories}
            onBrowse={(name, from) => header.current?.showProduct(name, from)}
          />
        )}
        {item && (
          <FeaturedProducts
            listing={products}
            shopping={shopping}
            onView={(name, from) => header.current?.showProduct(name, from)}
          />
        )}
        <InsideGadget
          showClock={products.some((p) => p.id === "clock")}
          onContact={(from) => header.current?.showProduct("Contact us", from)}
        />
      </main>
      <StoreFooter
        onOpen={(name, from) => header.current?.showProduct(name, from)}
      />
    </>
  );
}
