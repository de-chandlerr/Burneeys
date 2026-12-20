"use client";
import { useRef, useState, useEffect } from "react";
import { useShopping } from "./useShopping";
import FeaturedProducts from "./FeaturedProducts";
import StoreHeader from "../layout/StoreHeader";
import { products } from "./products";
import Gadget from "./Gadget";
import CategoryCards from "./CategoryCards";
import s from "./Carousel.module.css";

export default function Storefront() {
  const shopping = useShopping();
  const header = useRef<{
    showProduct: (name: string, from: HTMLButtonElement) => void;
  }>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [hidden, setHidden] = useState(false);
  const item = products[index];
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
    if (stopped) return;
    const timer = setTimeout(
      () => setIndex((i) => (i + 1) % products.length),
      6000,
    );
    return () => clearTimeout(timer);
  }, [index, stopped]);
  function select(n: number) {
    setIndex((n + products.length) % products.length);
  }
  return (
    <>
      <StoreHeader shopping={shopping} ref={header} />
      <main className="min-h-screen bg-background">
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
          onTouchStart={(e) => {
            const t = e.touches[0];
            start.current =
              e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
          }}
          onTouchCancel={() => {
            start.current = null;
          }}
          onTouchEnd={(e) => {
            if (!start.current) return;
            const t = e.changedTouches[0],
              dx = t.clientX - start.current.x,
              dy = t.clientY - start.current.y;
            start.current = null;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4)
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
              <button
                className={s.cta}
                onClick={(e) => {
                  header.current?.showProduct(item.title, e.currentTarget);
                }}
              >
                View product
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <path d="M5 19 19 5M5 5h14v14" />
                </svg>
              </button>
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
              ‹
            </button>
            {products.map((p, i) => (
              <button
                key={p.id}
                className={s.dot}
                aria-label={"Show " + p.title}
                aria-current={i === index ? "true" : undefined}
                onClick={() => select(i)}
              >
                <span />
              </button>
            ))}
            <button aria-label="Next slide" onClick={() => select(index + 1)}>
              ›
            </button>
          </div>
        </section>
        <CategoryCards
          onBrowse={(name, from) => header.current?.showProduct(name, from)}
        />
        <FeaturedProducts
          shopping={shopping}
          onView={(name, from) => header.current?.showProduct(name, from)}
        />
      </main>
    </>
  );
}
