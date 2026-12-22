"use client";
import { signalNavigation } from "../loading/NavigationMotion";
import { AccountPanel, SavedPanel } from "./StorePanels";
import { Cart, Toast } from "../shopping/Cart";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { useShopping, type Shopping } from "../home/useShopping";
import CategoryMenu from "./CategoryMenu";
import { contactURL } from "./StoreLinks";
import { prices } from "../home/prices";
import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useImperativeHandle,
  type Ref,
} from "react";
import s from "./StoreHeader.module.css";

const paths = {
  headset:
    "M3 13v-2a9 9 0 0 1 18 0v6q0 5-9 5M3 11h4v8H5q-2 0-2-2ZM21 11h-4v8h2q2 0 2-2Z",
  cart: "M2 3h3l3 13h11l3-10H6 M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0 M20 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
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

import Gadget from "../home/Gadget";
import { categories, products as items } from "../home/products";

export default function StoreHeader({
  ref,
  catalogue = false,
  activeTab = catalogue ? "shop" : "home",
  shopping,
}: {
  catalogue?: boolean;
  activeTab?: "home" | "shop" | null;
  shopping?: Shopping;
  ref?: Ref<{ showProduct: (name: string, from: HTMLButtonElement) => void }>;
}) {
  const [panel, setPanel] = useState("");
  const [query, setQuery] = useState("");
  const local = useShopping();
  const side = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<"Account" | "Wishlist" | null>(null);
  const basket = useRef<HTMLDialogElement>(null);
  const { add, lines, saved, toggleSaved } = shopping ?? local;
  const trigger = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const wordmark = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const logo = wordmark.current;
    if (
      !logo ||
      location.pathname !== "/" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    try {
      if (sessionStorage.getItem("burneeys-intro")) return;
      sessionStorage.setItem("burneeys-intro", "1");
    } catch {
      return;
    }
    logo.animate(
      [
        { filter: "drop-shadow(0 0 0 transparent)" },
        {
          filter: "drop-shadow(0 0 9px #00d9ff) drop-shadow(0 0 18px #2563ff)",
        },
        { filter: "drop-shadow(0 0 0 transparent)" },
      ],
      { duration: 900, easing: "ease-in-out" },
    );
  }, []);
  const navigate = useCallback(
    (url: string) => {
      signalNavigation(url);
      router.push(url);
    },
    [router],
  );
  const menu = useRef<HTMLDialogElement>(null),
    search = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const launch = useCallback(
    (el: HTMLDialogElement | null, from: HTMLButtonElement) => {
      if (!el) return;
      setPanel("");
      opener.current = from;
      el.showModal();
      if (el === search.current) input.current?.focus({ preventScroll: true });
    },
    [],
  );
  const present = useCallback(
    (name: string, from: HTMLButtonElement) => {
      if (name === "Account" || name === "Wishlist") {
        setView(name);
        launch(side.current, from);
        return;
      }
      const product = items.find((item) => item.title === name);
      if (product) {
        setPanel("");
        navigate("/shop/" + product.id);
        return;
      }
      if (name === "All products" || categories.includes(name)) {
        setPanel("");
        navigate(
          name === "All products"
            ? "/shop"
            : "/shop?category=" + encodeURIComponent(name),
        );
        return;
      }
      trigger.current = from;

      setPanel(name);
      requestAnimationFrame(() => {
        heading.current?.focus({ preventScroll: true });
        heading.current?.closest("header")?.scrollIntoView({ block: "start" });
      });
    },
    [navigate, launch],
  );
  useImperativeHandle(
    ref,
    () => ({
      showProduct: present,
    }),
    [present],
  );

  function close() {
    setPanel("");
    trigger.current?.focus();
  }

  function open(name: string) {
    if (name === panel) return close();
    if (!heading.current?.parentElement?.contains(document.activeElement)) {
      trigger.current = document.activeElement as HTMLElement;
    }
    setPanel(name);
    requestAnimationFrame(() => heading.current?.focus());
  }

  const results = items.filter((item) => {
    switch (panel) {
      case "Deals":
        return false;
      case "Best Sellers":
        return false;
      case "Trending":
        return false;
      case "All products":
      case "New Arrivals":
        return true;
      default:
        return item.groups.includes(panel) || item.title === panel;
    }
  });

  function control(label: string, icon: keyof typeof paths, count?: number) {
    return (
      <button
        aria-label={label + (count ? ", " + count : "")}
        aria-haspopup="dialog"
        onClick={(e) => {
          if (label === "Cart") launch(basket.current, e.currentTarget);
          else present(label, e.currentTarget);
        }}
      >
        <Icon name={icon} />
        {count !== undefined && <b>{count}</b>}
      </button>
    );
  }

  function dismissDrawer(el: HTMLDialogElement) {
    if (el.dataset.closing) return;
    function finish() {
      delete el.dataset.closing;
      el.close();
      opener.current?.focus({ preventScroll: true });
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !el.animate)
      return finish();
    const matchSearch = el === search.current || el === side.current;
    const start = getComputedStyle(el).transform;
    el.dataset.closing = "true";
    el.animate(
      [
        { transform: start === "none" ? "translateX(0)" : start },
        {
          transform:
            el === menu.current ? "translateX(-100%)" : "translateX(100%)",
        },
      ],
      matchSearch
        ? { duration: 320, easing: "cubic-bezier(0.2, 0.8, 0.22, 1)" }
        : { duration: 200, easing: "ease-in" },
    ).finished.then(finish, finish);
  }
  const dialogEvents = {
    onCancel: (e: React.SyntheticEvent<HTMLDialogElement>) => {
      e.preventDefault();
      dismissDrawer(e.currentTarget);
    },
    onClick: (e: React.MouseEvent<HTMLDialogElement>) => {
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      if (e.target === el && (e.clientX < rect.left || e.clientX > rect.right))
        dismissDrawer(el);
    },
  };
  function choose(name: string) {
    const el = menu.current?.open ? menu.current : search.current;
    if (el?.dataset.closing) return;
    el?.close();
    if (opener.current) present(name, opener.current);
  }

  const drag = useRef<{ x: number; left: number; active: boolean } | null>(
    null,
  );
  const blockClick = useRef(false);
  const term = query.toLowerCase().trim();
  const matches = items.filter((i) =>
    [i.title, ...i.groups].join(" ").toLowerCase().includes(term),
  );
  useEffect(() => {
    const small = matchMedia("(max-width: 860px)");
    function reset() {
      menu.current?.close();
      setPanel((p) => (p === "Categories" ? "" : p));
    }
    small.addEventListener("change", reset);
    return () => small.removeEventListener("change", reset);
  }, []);
  const root = useRef<HTMLElement>(null),
    cat = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const expanded = panel === "Categories";
  function cancel() {
    clearTimeout(timer.current);
  }
  function reveal() {
    cancel();
    trigger.current = cat.current;
    setPanel("Categories");
  }
  useEffect(() => {
    function dismiss(e: Event) {
      if (!root.current?.contains(e.target as Node)) setPanel("");
    }
    function escape(e: KeyboardEvent) {
      const dialog = side.current?.open
        ? side.current
        : search.current?.open
          ? search.current
          : menu.current?.open
            ? menu.current
            : null;
      if (e.key === "Escape" && dialog) {
        e.preventDefault();
        dismissDrawer(dialog);
        return;
      }
      if (e.key === "Escape" && panel) close();
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      cancel();
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [panel]);
  return (
    <>
      <header ref={root} data-catalogue={catalogue} className={s.header}>
        <div className={s.notice}>
          <div className={s.track}>
            {[0, 1].map((i) => (
              <div key={i} aria-hidden={i === 1}>
                {[
                  "Unusual gadgets for curious minds",
                  "Islandwide delivery",
                  "Explore new arrivals",
                  "Cash on delivery",
                  "Discover Burneeys",
                ].map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
        <nav aria-label="Store" className={s.nav} data-open={!!panel}>
          <div className={s.row}>
            <button
              className={s.hamburger}
              aria-label="Open menu"
              aria-haspopup="dialog"
              onClick={(e) => launch(menu.current, e.currentTarget)}
            >
              <Icon name="menu" />
            </button>
            <Link
              className={s.logo}
              href="/"
              aria-label="Burneeys home"
              onClick={() => setPanel("")}
            >
              <Image
                ref={wordmark}
                src="/logos/burneeys-transparent.svg"
                alt="Burneeys"
                loading="eager"
                width={1552}
                height={241}
              />
            </Link>
            <div className={s.links}>
              <Link
                href="/"
                aria-current={activeTab === "home" ? "page" : undefined}
                onClick={() => {
                  setPanel("");
                  if (window.location.pathname === "/") window.scrollTo(0, 0);
                }}
              >
                Home
              </Link>
              <Link
                href="/shop"
                aria-current={activeTab === "shop" ? "page" : undefined}
                onClick={() => setPanel("")}
              >
                Shop All
              </Link>
              <div
                className={s.dropdown}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") reveal();
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === "mouse") {
                    cancel();
                    timer.current = setTimeout(() => {
                      if (
                        !root.current?.querySelector(
                          "#store-categories :focus-visible",
                        )
                      )
                        setPanel((p) => (p === "Categories" ? "" : p));
                    }, 160);
                  }
                }}
                onKeyDown={(e) => {
                  if (["ArrowDown", "ArrowUp"].includes(e.key)) {
                    e.preventDefault();
                    reveal();
                    const down = e.key === "ArrowDown";
                    requestAnimationFrame(() => {
                      const buttons = Array.from(
                        root.current?.querySelectorAll<HTMLButtonElement>(
                          "#store-categories button",
                        ) ?? [],
                      );
                      const i = buttons.findIndex(
                        (b) => b === document.activeElement,
                      );
                      buttons[
                        i < 0
                          ? down
                            ? 0
                            : buttons.length - 1
                          : (i + (down ? 1 : -1) + buttons.length) %
                            buttons.length
                      ]?.focus();
                    });
                  }
                }}
              >
                <button
                  ref={cat}
                  aria-expanded={expanded}
                  aria-controls={expanded ? "store-categories" : undefined}
                  onClick={(e) => {
                    if (
                      expanded &&
                      (e.detail === 0 || !matchMedia("(hover:hover)").matches)
                    )
                      close();
                    else reveal();
                  }}
                >
                  Categories <Icon name="down" />
                </button>
                {expanded && (
                  <CategoryMenu
                    select={(name) => {
                      if (cat.current) present(name, cat.current);
                    }}
                  />
                )}
              </div>
              <button onClick={() => open("Contact us")}>Contact</button>
            </div>
            <div className={s.actions}>
              <button
                aria-label="Search"
                aria-haspopup="dialog"
                onClick={(e) => launch(search.current, e.currentTarget)}
              >
                <Icon name="search" />
              </button>
              {control("Account", "user")}
              {control("Wishlist", "heart", saved.length || undefined)}
              {control(
                "Cart",
                "cart",
                lines.reduce((n, l) => n + l.quantity, 0),
              )}
            </div>
          </div>
        </nav>
        {expanded && (
          <div
            className={s.shade}
            aria-hidden="true"
            onPointerDown={() => setPanel("")}
          />
        )}
        {panel && !expanded && (
          <section className={s.panel} aria-label={panel}>
            <div className={s.inner}>
              <h2 ref={heading} tabIndex={-1}>
                {panel}
              </h2>
              <button aria-label="Close panel" onClick={close}>
                <Icon name="close" />
              </button>
              {panel === "About Burneeys" ? (
                <p>
                  Burneeys is a Sri Lankan online shop for unusual electronic
                  gadgets, from hollow clocks to sound-reactive lights.
                </p>
              ) : panel === "Contact us" ? (
                <p>
                  {contactURL ? (
                    <a href={contactURL}>Chat with Burneeys support ↗</a>
                  ) : (
                    "Support chat isn’t connected yet."
                  )}
                </p>
              ) : (
                <div className={s.results}>
                  {items.map((item) =>
                    item.title === panel ? (
                      <p key={item.id}>{item.description}</p>
                    ) : null,
                  )}
                  <p role="status">
                    {results.length
                      ? results.length +
                        " sample item" +
                        (results.length === 1 ? "" : "s")
                      : "No items here yet. Try Shop All."}
                  </p>
                  {results.map((item) => (
                    <div className={s.product} key={item.id}>
                      <div
                        style={{
                          width:
                            panel === item.title
                              ? "min(24vw,160px)"
                              : "min(13vw,68px)",
                          background: "#2563ff",
                          borderRadius: 10,
                        }}
                      >
                        <Gadget id={item.id} paused />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        {panel === item.title ? (
                          <strong>{item.groups[0]}</strong>
                        ) : (
                          <button
                            style={{ fontWeight: 700, textAlign: "left" }}
                            onClick={(e) =>
                              present(item.title, e.currentTarget)
                            }
                          >
                            {item.title}
                          </button>
                        )}
                      </div>
                      <button
                        aria-label={"Save " + item.title}
                        aria-pressed={saved.includes(item.id)}
                        onClick={() => toggleSaved(item.id)}
                      >
                        <Icon name="heart" />
                      </button>
                      <button
                        aria-label={"Add to cart: " + item.title}
                        onClick={() => add(item.id)}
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

        <dialog
          ref={menu}
          className={s.drawer}
          data-side="left"
          aria-label="Menu"
          {...dialogEvents}
        >
          <div className={s.cap}>
            <strong>Menu</strong>
            <button
              aria-label="Close menu"
              onClick={(e) => dismissDrawer(e.currentTarget.closest("dialog")!)}
            >
              <Icon name="close" />
            </button>
          </div>
          <nav className={s.mobile} aria-label="Mobile navigation">
            <Link
              href="/"
              aria-current={activeTab === "home" ? "page" : undefined}
              onClick={() => {
                menu.current?.close();
                if (window.location.pathname === "/") window.scrollTo(0, 0);
              }}
            >
              Home
            </Link>
            <Link
              href="/shop"
              aria-current={activeTab === "shop" ? "page" : undefined}
              onClick={() => menu.current?.close()}
            >
              Shop All
            </Link>
            <details>
              <summary>
                Categories <Icon name="down" />
              </summary>
              {categories.map((c) => (
                <button key={c} onClick={() => choose(c)}>
                  {c}
                </button>
              ))}
            </details>
            <button onClick={() => choose("Contact us")}>Contact</button>
            <button onClick={() => choose("Account")}>
              <Icon name="user" />
              Account
            </button>
          </nav>
        </dialog>
        <dialog
          ref={side}
          className={s.drawer}
          aria-label={view ?? "Account"}
          {...dialogEvents}
          onClose={() => {
            if (!side.current?.open) setView(null);
          }}
        >
          <div className={s.cap}>
            <strong>
              {view === "Wishlist" ? "My wishlist" : "My account"}
            </strong>
            <button
              aria-label="Close panel"
              onClick={() => {
                if (side.current) dismissDrawer(side.current);
              }}
            >
              <Icon name="close" />
            </button>
          </div>
          {view === "Account" && (
            <AccountPanel close={() => side.current?.close()} />
          )}
          {view === "Wishlist" && (
            <SavedPanel
              shopping={shopping ?? local}
              close={() => side.current?.close()}
            />
          )}
        </dialog>
        <dialog
          ref={search}
          className={s.drawer}
          aria-label="Search products"
          {...dialogEvents}
        >
          <div className={s.cap}>
            <input
              type="search"
              placeholder="Search for anything"
              aria-label="Search gadgets"
              ref={input}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches.length === 1)
                  choose(matches[0].title);
              }}
            />
            <button
              aria-label="Close search"
              onClick={(e) => dismissDrawer(e.currentTarget.closest("dialog")!)}
            >
              <Icon name="close" />
            </button>
          </div>
          {!term && (
            <>
              <h3>Popular searches</h3>
              {[...items.map((i) => i.title), ...categories].map((t) => (
                <button
                  className={s.suggestion}
                  key={t}
                  onClick={() => {
                    setQuery(t);
                    input.current?.focus();
                  }}
                >
                  {t}
                </button>
              ))}
            </>
          )}
          <h3 aria-live="polite">
            {!term
              ? "Newest additions"
              : matches.length
                ? "Search results"
                : "No products found"}
          </h3>
          {!matches.length && <p>Try “clock”, “hourglass” or “sound”.</p>}

          <div
            className={s.picks}
            role="region"
            aria-label="Product suggestions"
            tabIndex={0}
            onPointerDown={(e) => {
              blockClick.current = false;
              if (e.pointerType !== "mouse" || e.button !== 0) return;
              drag.current = {
                x: e.clientX,
                left: e.currentTarget.scrollLeft,
                active: false,
              };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || e.pointerType !== "mouse") return;
              if (!(e.buttons & 1)) {
                drag.current = null;
                return;
              }
              const dx = e.clientX - d.x;
              if (!d.active && Math.abs(dx) < 5) return;
              if (!d.active) {
                e.currentTarget.setPointerCapture(e.pointerId);
                d.active = true;
                blockClick.current = true;
              }
              e.currentTarget.scrollLeft = d.left - dx;
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
            onClickCapture={(e) => {
              if (blockClick.current && e.detail) {
                e.stopPropagation();
                e.preventDefault();
                blockClick.current = false;
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                e.currentTarget.scrollBy({
                  left:
                    (e.key === "ArrowRight" ? 1 : -1) *
                    e.currentTarget.clientWidth *
                    0.55,
                });
              }
            }}
          >
            {matches.map((i) => (
              <div key={i.id}>
                <button onClick={() => choose(i.title)}>
                  <Gadget id={i.id} paused />
                  {i.title}
                  <strong>Rs. {prices[i.id].toLocaleString("en-US")}</strong>
                </button>
                <button
                  aria-label={"Save " + i.title}
                  aria-pressed={saved.includes(i.id)}
                  onClick={() => toggleSaved(i.id)}
                >
                  <Icon name="heart" />
                </button>
              </div>
            ))}
          </div>
        </dialog>
      </header>
      <Toast />
      <Cart ref={basket} shopping={shopping ?? local} />
    </>
  );
}
