"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import StoreHeader from "../layout/StoreHeader";
import StoreFooter from "../layout/StoreFooter";
import FeaturedProducts from "../home/FeaturedProducts";
import { useShopping } from "../home/useShopping";
import { products, categories } from "../home/products";
import { prices } from "../home/prices";
import s from "./ShopAll.module.css";

const ceiling = Math.max(
  1000,
  ...Object.values(prices).map((p) => Math.ceil(p / 1000) * 1000),
);
const money = (n: number) => "Rs. " + n.toLocaleString("en-US");
type Bounds = [number, number];
function readPrice(raw: string | null): Bounds {
  const [low, high] = raw?.split("-").map(Number) ?? [];
  return Number.isInteger(low) &&
    Number.isInteger(high) &&
    low >= 0 &&
    low < high &&
    high <= ceiling
    ? [low, high]
    : [0, ceiling];
}
const availability = ["All items", "In stock", "Out of stock"];
const orders = [
  "Newest",
  "Price: Low to high",
  "Price: High to low",
  "Name: A to Z",
];
const groups = ["Filters", "Category", "Price", "Availability", "Sort"];
// Catalogue order and stock are sample values until inventory is connected.
const stock: Record<string, boolean> = {
  clock: true,
  hourglass: true,
  visualizer: true,
};

export default function ShopAll() {
  const params = useSearchParams();
  const header = useRef<{
    showProduct: (name: string, from: HTMLButtonElement) => void;
  }>(null);
  const shopping = useShopping();
  const controls = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState("");
  const chosen = categories.filter((c) =>
    params.getAll("category").includes(c),
  );
  const option = (key: string, values: string[]) =>
    Math.max(0, values.indexOf(params.get(key) ?? ""));
  const [draft, setDraft] = useState<Bounds | null>(null);
  const [low, high] = draft ?? readPrice(params.get("price"));
  const price = low > 0 || high < ceiling;
  const handle = useRef(0);
  function commit(bounds: Bounds) {
    update(
      "price",
      bounds[0] === 0 && bounds[1] === ceiling ? [] : [bounds.join("-")],
    );
    setDraft(null);
  }
  function move(index: number, value: number): Bounds {
    return index === 0
      ? [Math.max(0, Math.min(value, high - 1)), high]
      : [low, Math.min(ceiling, Math.max(value, low + 1))];
  }
  function at(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return (
      Math.round((((e.clientX - rect.left) / rect.width) * ceiling) / 10) * 10
    );
  }
  const availabilityIndex = option("stock", availability),
    order = option("sort", orders);
  const count = chosen.length + Number(price) + Number(availabilityIndex > 0);
  function update(key: string, values: string[]) {
    const q = new URLSearchParams(window.location.search);
    for (const k of key === "reset" ? ["category", "price", "stock"] : [key])
      q.delete(k);
    for (const value of values) q.append(key, value);
    window.history.replaceState(
      null,
      "",
      q.size ? "/shop?" + q.toString() : "/shop",
    );
  }
  function toggle(c: string) {
    update(
      "category",
      chosen.includes(c) ? chosen.filter((x) => x !== c) : [...chosen, c],
    );
  }
  function close() {
    setDraft(null);
    controls.current
      ?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')
      ?.focus({ preventScroll: true });
    setOpen("");
  }
  useEffect(() => {
    if (!open) return;
    function away(e: Event) {
      if (!controls.current?.contains(e.target as Node)) {
        setDraft(null);
        setOpen("");
      }
    }
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
    };
  }, [open]);
  const results = products.filter((item) => {
    const amount = prices[item.id];

    return (
      (!chosen.length || chosen.some((c) => item.groups.includes(c))) &&
      amount >= low &&
      amount <= high &&
      (!availabilityIndex || (stock[item.id] ? 1 : 2) === availabilityIndex)
    );
  });
  if (order === 1 || order === 2)
    results.sort(
      (a, b) => (prices[a.id] - prices[b.id]) * (order === 1 ? 1 : -1),
    );
  if (order === 3) results.sort((a, b) => a.title.localeCompare(b.title));
  function radios(
    label: string,
    key: string,
    values: string[],
    active: number,
  ) {
    return (
      <fieldset>
        <legend>{label}</legend>
        {values.map((value, i) => (
          <label key={value}>
            <input
              type="radio"
              name={key}
              checked={active === i}
              onChange={() => {
                update(key, i ? [value] : []);
                if (key === "sort") close();
              }}
            />
            {value}
          </label>
        ))}
      </fieldset>
    );
  }
  const tags = [...chosen.map((c) => ({ label: c, remove: () => toggle(c) }))];
  if (price)
    tags.push({
      label: money(low) + " – " + money(high),
      remove: () => update("price", []),
    });
  if (availabilityIndex)
    tags.push({
      label: availability[availabilityIndex],
      remove: () => update("stock", []),
    });
  return (
    <>
      <StoreHeader catalogue ref={header} shopping={shopping} />
      <main className={s.page}>
        <div className={s.container}>
          <div className={s.heading}>
            <h1>Shop All</h1>
            <span aria-live="polite">
              {results.length} {results.length === 1 ? "product" : "products"}
            </span>
          </div>
          <div
            ref={controls}
            className={s.bar}
            onKeyDown={(e) => {
              if (open && e.key === "Escape") {
                e.preventDefault();
                close();
              }
            }}
          >
            {groups.map((g) => {
              const all = g === "Filters",
                sort = g === "Sort",
                active = open === g;
              const name = "quick-" + g.toLowerCase();
              return (
                <div key={g} className={s.group}>
                  <button
                    type="button"
                    id={name}
                    className={s.trigger}
                    aria-expanded={active}
                    aria-controls={active ? name + "-options" : undefined}
                    onClick={() => setOpen(active ? "" : g)}
                  >
                    {all && (
                      <svg
                        aria-hidden="true"
                        width="19"
                        height="19"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path d="M2 7h10m5 0h5M2 17h5m5 0h10" />
                        <circle cx="14.5" cy="7" r="2.5" />
                        <circle cx="9.5" cy="17" r="2.5" />
                      </svg>
                    )}
                    {sort ? <span>Sort by: {orders[order]}</span> : g}
                    {all && <b aria-hidden={!count}>{count || "–"}</b>}
                    {!all && (
                      <svg
                        aria-hidden="true"
                        width="15"
                        height="15"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path d="m3 6 5 5 5-5" />
                      </svg>
                    )}
                  </button>
                  {active && (
                    <div
                      id={name + "-options"}
                      className={s.pop}
                      role="group"
                      aria-labelledby={name}
                    >
                      <div className={all ? s.combined : undefined}>
                        {(all || g === "Category") && (
                          <fieldset>
                            <legend>Category</legend>
                            {categories.map((c) => (
                              <label key={c}>
                                <input
                                  type="checkbox"
                                  checked={chosen.includes(c)}
                                  onChange={() => toggle(c)}
                                />
                                {c}
                              </label>
                            ))}
                          </fieldset>
                        )}
                        {(all || g === "Price") && (
                          <fieldset>
                            <legend>Price</legend>
                            <div className={s.amounts}>
                              <span>{money(low)}</span>
                              <span>{money(high)}</span>
                            </div>
                            <div
                              className={s.range}
                              onPointerDown={(e) => {
                                if (!e.isPrimary || e.button !== 0) return;
                                e.currentTarget.setPointerCapture(e.pointerId);
                                const value = at(e);
                                handle.current =
                                  value < (low + high) / 2 ? 0 : 1;
                                e.currentTarget
                                  .querySelectorAll("input")
                                  [handle.current].focus({
                                    preventScroll: true,
                                  });
                                setDraft(move(handle.current, value));
                              }}
                              onPointerMove={(e) => {
                                if (
                                  e.currentTarget.hasPointerCapture(e.pointerId)
                                )
                                  setDraft(move(handle.current, at(e)));
                              }}
                              onPointerUp={(e) => {
                                if (
                                  e.currentTarget.hasPointerCapture(e.pointerId)
                                )
                                  commit(move(handle.current, at(e)));
                              }}
                              onPointerCancel={() => setDraft(null)}
                            >
                              <div className={s.track}>
                                <div
                                  style={{
                                    left: (low / ceiling) * 100 + "%",
                                    right: (1 - high / ceiling) * 100 + "%",
                                  }}
                                />
                              </div>
                              {[low, high].map((v, i) => (
                                <span
                                  key={i}
                                  className={s.thumb}
                                  style={{ left: (v / ceiling) * 100 + "%" }}
                                >
                                  <input
                                    type="range"
                                    aria-label={
                                      i ? "Maximum price" : "Minimum price"
                                    }
                                    aria-valuetext={money(v)}
                                    min={i ? low + 1 : 0}
                                    max={i ? ceiling : high - 1}
                                    step={1}
                                    value={v}
                                    onKeyDown={(e) => {
                                      if (
                                        [
                                          "ArrowLeft",
                                          "ArrowRight",
                                          "ArrowUp",
                                          "ArrowDown",
                                        ].includes(e.key)
                                      ) {
                                        e.preventDefault();
                                        commit(
                                          move(
                                            i,
                                            v +
                                              ([
                                                "ArrowLeft",
                                                "ArrowDown",
                                              ].includes(e.key)
                                                ? -10
                                                : 10),
                                          ),
                                        );
                                      }
                                    }}
                                    onChange={(e) =>
                                      commit(move(i, e.target.valueAsNumber))
                                    }
                                  />
                                </span>
                              ))}
                            </div>
                          </fieldset>
                        )}
                        {(all || g === "Availability") &&
                          radios(
                            "Availability",
                            "stock",
                            availability,
                            availabilityIndex,
                          )}
                        {sort && radios("Sort by", "sort", orders, order)}
                      </div>
                      {!sort && (
                        <div className={s.bottom}>
                          <button
                            type="button"
                            onClick={() =>
                              update(
                                all
                                  ? "reset"
                                  : g === "Availability"
                                    ? "stock"
                                    : g.toLowerCase(),
                                [],
                              )
                            }
                          >
                            {all ? "Clear all" : "Clear"}
                          </button>
                          <button type="button" onClick={close}>
                            Show {results.length}{" "}
                            {results.length === 1 ? "product" : "products"}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {count > 0 && (
            <div className={s.tags}>
              {tags.map((t) => (
                <button
                  type="button"
                  key={t.label}
                  onClick={t.remove}
                  aria-label={"Remove " + t.label}
                >
                  {t.label} ×
                </button>
              ))}
              <button type="button" onClick={() => update("reset", [])}>
                Clear all
              </button>
            </div>
          )}
        </div>
        {results.length ? (
          <FeaturedProducts
            entries={results}
            shopping={shopping}
            onView={(name, from) => header.current?.showProduct(name, from)}
          />
        ) : (
          <div className={s.empty}>
            <h2>No products match these filters.</h2>
            <button type="button" onClick={() => update("reset", [])}>
              Show all products
            </button>
          </div>
        )}
      </main>
      <StoreFooter
        onOpen={(name, from) => header.current?.showProduct(name, from)}
      />
    </>
  );
}
