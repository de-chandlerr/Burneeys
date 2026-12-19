"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useImperativeHandle, type Ref } from "react";
import s from "./StoreHeader.module.css";

const paths = {
  search: "M17 17l5 5 M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0",
  heart: "M12 21 3 12C-2 5 7-1 12 6c5-7 14-1 9 6Z",
  user: "M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2Z",
  bag: "M4 7h16l1 15H3Z M8 9V6a4 4 0 0 1 8 0v3",
  truck:
    "M1 17V5h13v12H8 M14 9h5l4 5v3h-2 M14 17h2 M3 17H1 M8 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M21 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
  tag: "M2 13 13 2h9v9L11 22Z M17 7h.1",
  grid: "M2 2h8v8H2Z M14 2h8v8h-8Z M2 14h8v8H2Z M14 14h8v8h-8Z",
  down: "M5 9l7 7 7-7",
  menu: "M2 5h20M2 12h20M2 19h20",
  close: "M5 5l14 14M19 5 5 19",
};

function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill={name === "grid" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

const links = ["New arrivals", "Audio", "Wearables", "Accessories", "Deals"];
const items = [
  { id: "speaker", title: "Pocket Speaker", group: "Audio", deal: true },
  { id: "headphones", title: "Studio Headphones", group: "Audio", deal: false },
  { id: "watch", title: "Active Watch", group: "Wearables", deal: false },
  { id: "camera", title: "Mini Camera", group: "Accessories", deal: true },
];

export default function StoreHeader({
  ref,
}: {
  ref?: Ref<{ showAudio: (from: HTMLButtonElement) => void }>;
}) {
  const [panel, setPanel] = useState("");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const trigger = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useImperativeHandle(
    ref,
    () => ({
      showAudio(from) {
        trigger.current = from;
        setQuery("");
        setPanel("Audio");
        requestAnimationFrame(() => {
          heading.current?.focus({ preventScroll: true });
          heading.current
            ?.closest("header")
            ?.scrollIntoView({ block: "start" });
        });
      },
    }),
    [],
  );

  function close() {
    setPanel("");
    trigger.current?.focus();
  }

  function open(name: string) {
    if (name === panel && name !== "Search") return close();
    if (!heading.current?.parentElement?.contains(document.activeElement)) {
      trigger.current = document.activeElement as HTMLElement;
    }
    setPanel(name);
    if (name !== "Search")
      requestAnimationFrame(() => heading.current?.focus());
  }

  function toggle(list: string[], id: string) {
    return list.includes(id)
      ? list.filter((value) => value !== id)
      : [...list, id];
  }

  const results = items.filter((item) => {
    switch (panel) {
      case "Search":
        return (item.title + " " + item.group)
          .toLowerCase()
          .includes(query.trim().toLowerCase());
      case "Wishlist":
        return saved.includes(item.id);
      case "Cart":
        return cart.includes(item.id);
      case "Deals":
        return item.deal;
      case "New arrivals":
        return true;
      default:
        return item.group === panel;
    }
  });

  function control(label: string, icon: keyof typeof paths, count = 0) {
    return (
      <button
        aria-label={label + (count ? ", " + count : "")}
        aria-expanded={panel === label}
        onClick={() => open(label)}
      >
        <Icon name={icon} />
        {count > 0 && <b>{count}</b>}
      </button>
    );
  }

  const nav = links.map((label) => (
    <button
      key={label}
      onClick={() => open(label)}
      aria-expanded={panel === label}
    >
      {label === "Deals" && <Icon name="tag" />}
      {label}
    </button>
  ));

  return (
    <header
      className={s.header}
      onKeyDown={(e) => {
        if (e.key === "Escape" && panel) close();
      }}
    >
      <div className={s.notice}>
        <Icon name="truck" />
        Islandwide delivery in Sri Lanka
      </div>
      <div className={s.top}>
        <div className={s.menu}>{control("Menu", "menu")}</div>
        <Link className={s.logo} href="/" aria-label="Burneeys home">
          <Image
            src="/logos/burneeys-transparent.svg"
            alt="Burneeys"
            width={1552}
            height={241}
          />
        </Link>
        <div className={s.searchRow}>
          <form
            role="search"
            className={s.search}
            onSubmit={(e) => {
              e.preventDefault();
              open("Search");
            }}
          >
            <input
              aria-label="Search gadgets"
              placeholder="Search gadgets"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (panel !== "Search") open("Search");
              }}
            />
            <button aria-label="Search">
              <Icon name="search" />
            </button>
          </form>
        </div>
        <div className={s.actions}>
          {control("Wishlist", "heart", saved.length)}
          {control("Account", "user")}
          {control("Cart", "bag", cart.length)}
        </div>
      </div>
      <nav aria-label="Store" className={s.nav}>
        <div className={s.row}>
          <button
            onClick={() => open("Categories")}
            aria-expanded={panel === "Categories"}
          >
            <Icon name="grid" />
            Categories
            <Icon name="down" />
          </button>
          {nav}
        </div>
      </nav>
      {panel && (
        <section className={s.panel} aria-label={panel}>
          <div className={s.inner}>
            <h2 ref={heading} tabIndex={-1}>
              {panel}
            </h2>
            <button aria-label="Close panel" onClick={close}>
              <Icon name="close" />
            </button>
            {panel === "Menu" || panel === "Categories" ? (
              <div className={s.options}>
                {nav}
                {panel === "Menu" && (
                  <>
                    <button onClick={() => open("Wishlist")}>
                      Wishlist ({saved.length})
                    </button>
                    <button onClick={() => open("Account")}>Account</button>
                  </>
                )}
              </div>
            ) : panel === "Account" ? (
              <p>Sign-in will be available when accounts are connected.</p>
            ) : (
              <div className={s.results}>
                <p role="status">
                  {results.length
                    ? results.length +
                      " sample item" +
                      (results.length === 1 ? "" : "s")
                    : panel === "Wishlist" || panel === "Cart"
                      ? "No items yet. Try New arrivals."
                      : "No matches. Try speaker, headphones, watch or camera."}
                </p>
                {results.map((item) => (
                  <div className={s.product} key={item.id}>
                    <Image
                      src={"/design-system/" + item.id + ".svg"}
                      width={52}
                      height={52}
                      alt=""
                    />
                    <strong>{item.title}</strong>
                    <button
                      aria-label={"Save " + item.title}
                      aria-pressed={saved.includes(item.id)}
                      onClick={() => setSaved((old) => toggle(old, item.id))}
                    >
                      <Icon name="heart" />
                    </button>
                    <button
                      aria-label={"Cart, " + item.title}
                      aria-pressed={cart.includes(item.id)}
                      onClick={() => setCart((old) => toggle(old, item.id))}
                    >
                      <Icon name="bag" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </header>
  );
}
