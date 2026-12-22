import { useState } from "react";
import Image from "next/image";
import type { Listing } from "../../lib/listing";
import { useRouter } from "next/navigation";
import { signalNavigation } from "../loading/NavigationMotion";
import Gadget from "./Gadget";

import type { Shopping } from "./useShopping";
import s from "./FeaturedProducts.module.css";
import status from "./LowStock.module.css";

function Icon({ name }: { name: "heart" | "bag" | "check" }) {
  return (
    <svg
      width="25"
      height="25"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d={
          name === "heart"
            ? "M12 21 3 12C-2 5 7-1 12 6c5-7 14-1 9 6Z"
            : name === "bag"
              ? "M4 7h16l1 15H3Z M8 9V6a4 4 0 0 1 8 0v3"
              : "m5 12 4 4L19 6"
        }
      />
    </svg>
  );
}

type Row = Listing["products"][number];
function Card({ row, shopping }: { row: Row; shopping: Shopping }) {
  const { id, title, variants, inStock } = row;
  const router = useRouter();
  const [chosen, setChosen] = useState("");
  const [preview, setPreview] = useState("");
  const current =
    variants.find((v) => v.finish === (preview || chosen || row.finish)) ??
    variants[0];
  const { finish, price, regularPrice } = current;
  const already =
    shopping.lines.find((l) => l.id === id && l.finish === finish)?.quantity ??
    0;
  const canAdd = current.inStock && already < current.units;
  function open() {
    const url =
      "/shop/" +
      encodeURIComponent(id) +
      "?finish=" +
      encodeURIComponent(finish);
    signalNavigation(url);
    router.push(url);
  }
  const colors = variants.filter((v) => v.inStock);
  const image = row.cover;
  return (
    <article
      className={s.card}
      data-product={id}
      data-finish={finish}
      onPointerEnter={(e) => {
        if (
          e.pointerType !== "mouse" ||
          chosen ||
          !window.matchMedia("(hover:hover)").matches
        )
          return;
        const other = (inStock ? colors : variants).find(
          (v) => v.finish !== row.finish,
        );
        if (other) setPreview(other.finish);
      }}
      onPointerLeave={() => setPreview("")}
    >
      <div className={s.frame}>
        <button
          type="button"
          className={s.view}
          onClick={open}
          aria-label={"View " + title + " in " + finish}
        >
          <span className={s.art} data-grey={finish === "Graphite"}>
            {image && /^(\/|https:\/\/)/.test(image) ? (
              <Image
                src={image}
                alt={title}
                fill
                unoptimized
                style={{ objectFit: "contain" }}
              />
            ) : (
              <Gadget id={id} paused />
            )}
          </span>
        </button>
        {!inStock && <span className={s.soldOut}>Sold out</span>}
        <button
          type="button"
          className={s.heart}
          aria-label={"Save " + title}
          aria-pressed={shopping.saved.includes(id)}
          onClick={() => shopping.toggleSaved(id)}
        >
          <Icon name="heart" />
        </button>
        {current.inStock && (
          <button
            type="button"
            className={s.bag}
            disabled={!canAdd}
            aria-label={
              (canAdd ? "Add to cart: " : "Stock limit reached: ") +
              title +
              " · " +
              finish
            }
            onClick={() => {
              if (canAdd) {
                setChosen(finish);
                setPreview("");
                shopping.add(id, finish);
              }
            }}
          >
            <Icon name="bag" />
            <span>{canAdd ? "Add to cart" : "Stock limit reached"}</span>
          </button>
        )}
      </div>
      <button className={s.name} type="button" onClick={open}>
        {title}
      </button>
      <span className={s.price}>
        Rs. {price.toLocaleString("en-US")}{" "}
        {price < regularPrice && (
          <del>Rs. {regularPrice.toLocaleString("en-US")}</del>
        )}
      </span>
      <div className={s.options}>
        <span className={s.count}>
          {inStock
            ? "Available in " +
              colors.length +
              " colour" +
              (colors.length === 1 ? "" : "s")
            : variants.length + " colour" + (variants.length === 1 ? "" : "s")}
        </span>
        <div
          className={s.swatches}
          role="group"
          aria-label={title + " colours"}
        >
          {variants.map((v) => (
            <button
              key={v.finish}
              type="button"
              title={v.finish + (v.inStock ? "" : " · Sold out")}
              aria-label={v.finish + (v.inStock ? "" : " · Sold out")}
              aria-pressed={finish === v.finish}
              data-empty={!v.inStock}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setPreview(v.finish);
              }}
              onClick={() => {
                setChosen(v.finish);
                setPreview("");
              }}
            >
              <span
                style={{
                  backgroundColor:
                    v.finish === "Graphite"
                      ? "#777e8a"
                      : v.finish === "Black"
                        ? "#131522"
                        : v.finish,
                }}
              />
            </button>
          ))}
        </div>
      </div>
      {current.inStock ? (
        <span className={current.units <= 5 ? status.low : s.stock}>
          {current.units <= 5 ? current.units + " in stock" : "In stock"}
        </span>
      ) : inStock ? (
        <span className={s.unavailable}>{finish} sold out</span>
      ) : null}
    </article>
  );
}
export default function FeaturedProducts({
  listing,
  compact = false,
  shopping,
  onView,
}: {
  listing: Listing["products"];
  compact?: boolean;
  shopping: Shopping;
  onView: (name: string, from: HTMLButtonElement) => void;
}) {
  const gridOnly = compact;
  const rows = listing;
  return (
    <section
      className={s.shelf}
      aria-label={gridOnly ? "Products" : undefined}
      aria-labelledby={gridOnly ? undefined : "featured-title"}
    >
      <div className={s.wrap}>
        {!gridOnly && (
          <div className={s.lead}>
            <h2 id="featured-title">Featured products</h2>
            <button
              type="button"
              onClick={(e) => onView("All products", e.currentTarget)}
            >
              View all <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
        <div className={s.grid}>
          {rows.map((row) => (
            <Card key={row.id} row={row} shopping={shopping} />
          ))}
        </div>
      </div>
    </section>
  );
}
