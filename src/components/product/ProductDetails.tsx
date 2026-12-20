"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import StoreHeader from "../layout/StoreHeader";
import StoreFooter from "../layout/StoreFooter";
import Gadget from "../home/Gadget";
import { products } from "../home/products";
import { prices } from "../home/prices";
import { useShopping } from "../home/useShopping";
import s from "./ProductDetails.module.css";

const money = (n: number) => "Rs. " + n.toLocaleString("en-US");
type Item = (typeof products)[number];
const details: Record<
  string,
  { intro: string; spec: string; images: string[] }
> = {
  clock: {
    intro:
      "Two hands float inside an open ring. A quiet visual trick for your desk, shelf or bedside table.",
    spec: "Analog display · Open ring · Tabletop base",
    images: ["front", "/images/categories/time.webp", "detail"],
  },
  hourglass: {
    intro: "Watch amber lights fall through the centre of a digital hourglass.",
    spec: "Amber LED display · Twin diamond panels · Tabletop base",
    images: ["front", "/images/categories/glow.webp", "detail"],
  },
  visualizer: {
    intro:
      "A row of colourful lights brings the rhythm of your music to your desk.",
    spec: "Multicolour LED bars · Landscape display · Tabletop",
    images: ["front", "/images/categories/sound.webp", "detail"],
  },
};
const tabs = ["Product details", "Specifications", "Delivery"];
const paths = {
  heart: "M12 21 3 12C-2 5 7-1 12 6c5-7 14-1 9 6Z",
  bag: "M4 7h16l1 14H3Z M8 9V6a4 4 0 0 1 8 0v3",
  zoom: "M17 10A7 7 0 1 1 3 10a7 7 0 1 1 14 0M15 15l6 6M7 10h6M10 7v6",
  truck:
    "M2 17V5h13v12H8M15 9h4l3 4v4h-2M15 17h1M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  arrow: "M4 12h16m-6-6 6 6-6 6",
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden
      width="22"
      height="22"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
function Gallery({ item, finish }: { item: Item; finish: string }) {
  const [index, select] = useState(0);
  const zoom = useRef<HTMLDialogElement>(null);
  const images = details[item.id].images;
  const start = Math.floor(index / 4) * 4;
  function media(src: string, small = false) {
    return (
      <span
        className={s.media}
        data-detail={src === "detail"}
        data-grey={finish === "Graphite"}
      >
        {src.startsWith("/") ? (
          <Image
            src={src}
            fill
            unoptimized
            alt={item.title}
            style={{ objectFit: "contain" }}
          />
        ) : (
          <Gadget id={item.id} paused={small} />
        )}
      </span>
    );
  }
  return (
    <div className={s.gallery}>
      <button
        className={s.hero}
        aria-label={"Zoom " + item.title}
        onClick={() => zoom.current?.showModal()}
      >
        {media(images[index])}
        <span className={s.zoom}>
          <Icon name="zoom" />
        </span>
      </button>
      <div className={s.strip} role="group" aria-label="Product images">
        {images.slice(start, start + 4).map((src, i) => (
          <button
            key={start + i}
            aria-label={"Show image " + (start + i + 1)}
            aria-pressed={index === start + i}
            onClick={() => select(start + i)}
          >
            {media(src, true)}
          </button>
        ))}
        {images.length > 4 && (
          <>
            <button
              className={s.prev}
              disabled={!start}
              aria-label="Previous images"
              onClick={() => select(start - 4)}
            >
              ‹
            </button>
            <button
              className={s.next}
              disabled={start + 4 >= images.length}
              aria-label="More images"
              onClick={() => select(start + 4)}
            >
              ›
            </button>
          </>
        )}
      </div>
      <dialog
        ref={zoom}
        className={s.large}
        aria-label={item.title + " enlarged"}
        onClick={() => zoom.current?.close()}
      >
        {media(images[index], true)}
        <button className={s.zoom} aria-label="Close zoom">
          ×
        </button>
      </dialog>
    </div>
  );
}
export default function ProductDetails({ item }: { item: Item }) {
  const shopping = useShopping();
  const header = useRef<{
    showProduct: (name: string, from: HTMLButtonElement) => void;
  }>(null);
  const review = useRef<HTMLDialogElement>(null);
  const [finish, setFinish] = useState("Black"),
    [qty, setQty] = useState(1),
    [tab, setTab] = useState(0),
    [notice, setNotice] = useState("");
  const { id, title } = item;
  const data = details[id];
  const saved = shopping.saved.includes(id);
  function add() {
    shopping.add(id, finish, qty);
    setNotice("Added " + qty + " × " + title + " (" + finish + ") to cart.");
  }
  return (
    <>
      <StoreHeader catalogue ref={header} shopping={shopping} />
      <main className={s.page}>
        <nav aria-label="Breadcrumb">
          <Link href="/">Home</Link> / <Link href="/shop">Shop All</Link> /{" "}
          <b>{title}</b>
        </nav>
        <div className={s.layout}>
          <Gallery item={item} finish={finish} />
          <section className={s.copy}>
            <div className={s.meta}>
              {item.groups[0].toUpperCase()} <small>In stock</small>
            </div>
            <h1>{title}</h1>
            <strong>{money(prices[id])}</strong>
            <p>{data.intro}</p>
            <fieldset className={s.finish}>
              <legend>Finish</legend>
              {["Black", "Graphite"].map((f) => (
                <label key={f}>
                  <input
                    type="radio"
                    name="finish"
                    value={f}
                    checked={finish === f}
                    onChange={() => {
                      setFinish(f);
                      setNotice("");
                    }}
                  />
                  {f}
                </label>
              ))}
            </fieldset>
            <div className={s.quantity}>
              Quantity
              <div>
                <button
                  aria-label="Decrease quantity"
                  disabled={qty === 1}
                  onClick={() => {
                    setQty(qty - 1);
                    setNotice("");
                  }}
                >
                  −
                </button>
                <output>{qty}</output>
                <button
                  aria-label="Increase quantity"
                  onClick={() => {
                    setQty(qty + 1);
                    setNotice("");
                  }}
                >
                  +
                </button>
              </div>
            </div>
            <div className={s.actions}>
              <button onClick={add}>
                <Icon name="bag" />
                Add to cart
              </button>
              <button onClick={() => review.current?.showModal()}>
                Buy now <Icon name="arrow" />
              </button>
              <button
                aria-label={"Save " + title}
                aria-pressed={saved}
                onClick={() => shopping.toggleSaved(id)}
              >
                <Icon name="heart" />
              </button>
            </div>
            <div className={s.delivery}>
              <Icon name="truck" />
              Islandwide delivery <span>•</span> Cash on delivery
            </div>
            <div role="status" className={s.notice}>
              {notice}
            </div>
          </section>
        </div>
        <div className={s.tabs} role="group" aria-label="Product information">
          {tabs.map((t, i) => (
            <button key={t} aria-pressed={tab === i} onClick={() => setTab(i)}>
              {t}
            </button>
          ))}
        </div>
        <p aria-live="polite">
          {
            [
              item.description,
              data.spec + " · " + finish,
              "Islandwide delivery in Sri Lanka. Cash on delivery available.",
            ][tab]
          }
        </p>
        <section className={s.related}>
          <h2>You may also like</h2>
          {products
            .filter((p) => p.id !== id)
            .map((p) => (
              <Link key={p.id} href={"/shop/" + p.id}>
                <span>
                  <Gadget id={p.id} paused />
                </span>
                {p.title}
                <b>{money(prices[p.id])}</b>
              </Link>
            ))}
        </section>
        <dialog ref={review} className={s.review} aria-label="Order preview">
          <h2>Order preview</h2>
          <p>
            {qty} × {title} · {finish}
          </p>
          <strong>{money(qty * prices[id])}</strong>
          <p>Checkout is not connected yet. No order has been placed.</p>
          <button onClick={() => review.current?.close()}>Close</button>
        </dialog>
      </main>
      <StoreFooter
        onOpen={(name, from) => header.current?.showProduct(name, from)}
      />
    </>
  );
}
