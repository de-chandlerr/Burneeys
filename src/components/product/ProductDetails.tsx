"use client";
import { useState, useRef, useId } from "react";
import Link from "next/link";
import Image from "next/image";
import StoreHeader from "../layout/StoreHeader";
import StoreFooter from "../layout/StoreFooter";
import Gadget from "../home/Gadget";
import type { CatalogueProduct as Item } from "../../lib/catalogue";

import { useShopping } from "../home/useShopping";
import s from "./ProductDetails.module.css";

const money = (n: number) => "Rs. " + n.toLocaleString("en-US");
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
  const images = item.images.length
    ? item.images
    : [{ source: "front", alt: item.title }];
  const start = Math.floor(index / 4) * 4;
  function media({ source: src, alt }: Item["images"][number], small = false) {
    return (
      <span
        className={s.media}
        data-detail={src === "detail"}
        data-grey={finish === "Graphite"}
      >
        {src.startsWith("/") || src.startsWith("https://") ? (
          <Image
            src={src}
            fill
            unoptimized
            alt={alt || item.title}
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
export default function ProductDetails({
  item,
  initialFinish,
  related,
}: {
  item: Item;
  initialFinish: string;
  related: Item[];
}) {
  const finishGroup = useId();
  const shopping = useShopping();
  const header = useRef<{
    showProduct: (name: string, from: HTMLButtonElement) => void;
  }>(null);
  const review = useRef<HTMLDialogElement>(null);
  const [finish, setFinish] = useState(initialFinish),
    [qty, setQty] = useState(1),
    [tab, setTab] = useState(0);
  const { id, title } = item;
  const variant =
    item.variants.find((v) => v.finish === finish) ?? item.variants[0];
  const existing =
    shopping.lines.find((l) => l.id === id && l.finish === finish)?.quantity ??
    0;
  const price = variant.price;
  const available = variant.inStock && qty <= variant.units;
  const canAdd = available && qty + existing <= variant.units;

  const saved = shopping.saved.includes(id);
  function add() {
    if (canAdd) shopping.add(id, finish, qty);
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
              {item.categories[0]?.name.toUpperCase()}{" "}
              <small aria-live="polite" data-empty={!variant.inStock}>
                {!variant.inStock
                  ? "Sold out"
                  : variant.lowStock
                    ? "Low stock"
                    : "In stock"}
              </small>
            </div>
            <h1>{title}</h1>
            <strong>
              {money(price)}{" "}
              {variant.onSale && <del>{money(variant.regularPrice)}</del>}
            </strong>
            <p>{item.intro || item.description}</p>
            <fieldset className={s.finish}>
              <legend>Finish</legend>
              {item.variants.map(({ finish: f, inStock }) => (
                <label key={f}>
                  <input
                    type="radio"
                    name={finishGroup}
                    value={f}
                    checked={finish === f}
                    onChange={() => {
                      setFinish(f);
                      setQty(1);
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className={s.swatch}
                    data-finish={f}
                    data-selected={finish === f}
                  />
                  {f}
                  {!inStock && <small>Sold out</small>}
                </label>
              ))}
            </fieldset>
            <div className={s.quantity}>
              Quantity
              <div>
                <button
                  aria-label="Decrease quantity"
                  disabled={!variant.inStock || qty <= 1}
                  onClick={() => {
                    setQty(qty - 1);
                  }}
                >
                  −
                </button>
                <output>{qty}</output>
                <button
                  aria-label="Increase quantity"
                  disabled={!variant.inStock || qty >= variant.units}
                  onClick={() => {
                    setQty(qty + 1);
                  }}
                >
                  +
                </button>
              </div>
            </div>
            <div className={s.actions}>
              <button disabled={!canAdd} onClick={add}>
                <Icon name="bag" />
                {variant.inStock ? "Add to cart" : "Sold out"}
              </button>
              <button
                disabled={!available}
                onClick={() => review.current?.showModal()}
              >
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
            {available && !canAdd && (
              <p role="status">
                Your cart and this quantity exceed the stock available for{" "}
                {finish}.
              </p>
            )}
            <div className={s.delivery}>
              <Icon name="truck" />
              Islandwide delivery <span>•</span> Cash on delivery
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
              [
                ...item.specifications.map((x) => x.label + ": " + x.value),
                finish,
                item.warranty && "Warranty: " + item.warranty,
              ]
                .filter(Boolean)
                .join(" · "),
              "Islandwide delivery in Sri Lanka. Cash on delivery available.",
            ][tab]
          }
        </p>
        {item.videoUrl && /^(https:\/\/|\/[^/])/.test(item.videoUrl) && (
          <a
            className={s.demo}
            href={item.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Watch product demo ↗
          </a>
        )}
        {related.length > 0 && (
          <section className={s.related}>
            <h2>You may also like</h2>
            {related.map((p) => (
              <Link key={p.id} href={"/shop/" + encodeURIComponent(p.id)}>
                <span>
                  <Gadget id={p.id} paused />
                </span>
                {p.title}
                <b>
                  {p.inStock
                    ? money(
                        Math.min(
                          ...p.variants
                            .filter((v) => v.inStock)
                            .map((v) => v.price),
                        ),
                      )
                    : "Sold out"}
                </b>
              </Link>
            ))}
          </section>
        )}
        <dialog ref={review} className={s.review} aria-label="Order preview">
          <h2>Order preview</h2>
          <p>
            {qty} × {title} · {finish}
          </p>
          <strong>{money(qty * price)}</strong>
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
