"use client";
import Security from "./Security";
import ConfirmDialog from "./ConfirmDialog";
import Skeleton from "../loading/Skeleton";
import { signalNavigation } from "../loading/NavigationMotion";
import Addresses, { useAddresses, AddressSummary } from "./Addresses";
import Profile, { type Customer } from "./Profile";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Cart, Toast } from "../shopping/Cart";
import { useShopping } from "../home/useShopping";
import { products } from "../home/products";
import { prices } from "../home/prices";
import Gadget from "../home/Gadget";
import s from "./Dashboard.module.css";

const paths = {
  overview: "M3 3h7v8H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 15h7v6H3z",
  orders: "M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5M12 12v10M7.5 4.5l9 5",
  heart: "M12 21 3.8 13C-2 6 7 0 12 6c5-6 14 0 8.2 7Z",
  address:
    "M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  profile: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
  security: "M12 2Q9 5 4 5v7q0 6 8 10 8-4 8-10V5q-5 0-8-3ZM9 12l2 2 4-4",
  exit: "M10 3H3v18h7M9 12h12m-5-5 5 5-5 5",
  menu: "M3 5h18M3 12h18M3 19h18",
  close: "M5 5l14 14M19 5 5 19",
  arrow: "M5 19 19 5M7 5h12v12",
  right: "m9 6 6 6-6 6",
  bell: "M5 10a7 7 0 0 1 14 0q0 5 2 7H3q2-2 2-7M10 21q2 2 4 0",
  bag: "M4 6h16l1 15H3ZM4 6l3-4h10l3 4M8 10a4 4 0 1 0 8 0",
};
function icon(k: keyof typeof paths) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={paths[k]} />
    </svg>
  );
}
const pages = {
  overview: "Overview",
  orders: "My orders",
  heart: "Wishlist",
  address: "Addresses",
  profile: "My profile",
  security: "Security",
};
type Page = keyof typeof pages;
const sections: Record<Page, string> = {
  overview: "overview",
  orders: "orders",
  heart: "wishlist",
  address: "addresses",
  profile: "profile",
  security: "security",
};

function currentSection(): Page {
  if (typeof window === "undefined") return "overview";
  const section = new URL(window.location.href).searchParams.get("tab");
  return (
    (Object.keys(sections) as Page[]).find(
      (page) => sections[page] === section,
    ) ?? "overview"
  );
}

type Props = {
  email: string;
  name?: string | null;
  image?: string | null;
  google?: boolean;
  canLink?: boolean;
  notice: string;
  error: string;
  busy: boolean;
  logout: () => Promise<void>;
};
export default function Dashboard({
  email,
  name,
  image,
  google,
  canLink,
  notice,
  error,
  busy,
  logout,
}: Props) {
  useEffect(() => {
    // Retain only a visual preference for this document, never account data.
    document.documentElement.setAttribute("data-burneeys-dashboard-seen", "");
  }, []);
  const [compact, setCompact] = useState(false);
  const [confirmExit, askExit] = useState(false);
  const book = useAddresses();
  const [tab, select] = useState<Page>(currentSection);
  const drawer = useRef<HTMLDialogElement>(null),
    basket = useRef<HTMLDialogElement>(null),
    heading = useRef<HTMLHeadingElement>(null);
  const shopping = useShopping();
  const [sort, setSort] = useState("recent");
  const saved = shopping.saved.flatMap((id) =>
    products.filter((p) => p.id === id),
  );
  const entries = [...saved];
  if (sort === "name") entries.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "low" || sort === "high")
    entries.sort(
      (a, b) => (prices[a.id] - prices[b.id]) * (sort === "low" ? 1 : -1),
    );
  const [record, update] = useState<Customer | null>(null);
  const [failed, setFailed] = useState("");
  const [retry, reload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/account/profile", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok || data.email !== email) throw Error();
        return data;
      })
      .then((data) => {
        if (!controller.signal.aborted) update(data);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setFailed(
            "Could not load profile. Check your connection or sign in again.",
          );
      });
    return () => controller.abort();
  }, [email, retry]);
  const person = record?.email === email ? record : null;
  const picture = person ? person.photo || person.fallback : image;
  const full = (person ? person.name : name)?.trim() || "";
  const first = full.split(/\s+/)[0];
  const initials = (
    full
      ? full
          .split(/\s+/)
          .slice(0, 2)
          .map((x) => x[0])
          .join("")
      : email.slice(0, 1)
  ).toUpperCase();
  const avatar = (
    <span className={s.avatar}>
      {picture ? (
        <Image
          src={picture}
          alt=""
          referrerPolicy="no-referrer"
          width={52}
          height={52}
          unoptimized
        />
      ) : (
        initials
      )}
    </span>
  );
  useEffect(() => {
    const media = matchMedia("(min-width:941px)");
    const close = () => {
      if (media.matches) drawer.current?.close();
    };
    media.addEventListener("change", close);
    return () => media.removeEventListener("change", close);
  }, []);
  function dismiss() {
    const d = drawer.current;
    if (!d?.open) return;
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) {
      d.close();
      return;
    }
    const animation = d.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-100%)" }],
      { duration: 190, easing: "ease-in" },
    );
    animation.onfinish = () => d.close();
  }
  useEffect(() => {
    function restoreSection() {
      drawer.current?.close();
      select(currentSection());
    }
    window.addEventListener("popstate", restoreSection);
    return () => window.removeEventListener("popstate", restoreSection);
  }, []);

  function go(page: Page) {
    const url = new URL(window.location.href);
    if (page === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", sections[page]);
    if (url.href !== window.location.href) {
      signalNavigation(url.href);
      window.history.pushState(null, "", url.href);
    }
    drawer.current?.close();
    select(page);
    window.scrollTo(0, 0);
    requestAnimationFrame(() =>
      heading.current?.focus({ preventScroll: true }),
    );
  }
  const navigation = (
    <>
      <div className={s.who}>
        {avatar}
        <div>
          <strong>{full || email}</strong>
          <small>My account</small>
        </div>
      </div>
      <nav aria-label="Customer account">
        {(
          [
            "overview",
            "orders",
            "heart",
            "address",
            "profile",
            "security",
          ] as const
        ).map((k) => (
          <button
            key={k}
            aria-label={pages[k]}
            title={compact ? pages[k] : undefined}
            aria-current={tab === k ? "page" : undefined}
            onClick={() => go(k)}
          >
            {icon(k)}
            <span>{pages[k]}</span>
          </button>
        ))}
      </nav>
    </>
  );
  const address = (
    <section>
      <div className={s.between}>
        <h2>Delivery address</h2>
        {tab === "overview" && (
          <button className={s.link} onClick={() => go("address")}>
            View {icon("right")}
          </button>
        )}
      </div>
      <div className={s.item}>
        <i>{icon("address")}</i>
        <AddressSummary book={book} />
      </div>
    </section>
  );
  const order = (
    <section className={s.order}>
      <div className={s.tag}>{icon("orders")} ORDER TRACKING</div>
      <h2>No active orders</h2>
      <p>Follow your next delivery here, from confirmation to arrival.</p>
      <ol className={s.progress} aria-label="Delivery stages">
        {["Confirmed", "Packed", "Shipped", "Delivered"].map((label) => (
          <li key={label}>{label}</li>
        ))}
      </ol>
      <Link className={s.cta} href="/shop">
        Shop all {icon("arrow")}
      </Link>
    </section>
  );
  const history = (
    <section>
      <div className={s.between}>
        <h2>Recent orders</h2>
        {tab === "overview" && (
          <button className={s.link} onClick={() => go("orders")}>
            View all {icon("right")}
          </button>
        )}
      </div>
      <div className={s.item}>
        <i>{icon("bag")}</i>
        <p>Your order history will appear here after your first purchase.</p>
      </div>
    </section>
  );
  const wishlist = (
    <section>
      <div className={s.between}>
        <h2>Wishlist</h2>
        <button className={s.link} onClick={() => go("heart")}>
          View all {icon("right")}
        </button>
      </div>
      {saved.length ? (
        saved.slice(0, 2).map((p) => (
          <Link className={s.item} key={p.id} href={"/shop/" + p.id}>
            <span className={s.thumb}>
              <Gadget id={p.id} paused />
            </span>
            <div>
              <strong>{p.title}</strong>
              <small>Rs. {prices[p.id].toLocaleString("en-US")}</small>
            </div>
            {icon("right")}
          </Link>
        ))
      ) : (
        <div className={s.item}>
          <i>{icon("heart")}</i>
          <p>Tap the heart on a gadget to save it here.</p>
        </div>
      )}
    </section>
  );
  const googleLink = canLink ? (
    <form action="/api/auth/google?intent=link" method="post">
      <button className={s.cta}>Link Google</button>
    </form>
  ) : null;
  return (
    <div className={s.page}>
      <header>
        <button
          className={s.hamb}
          aria-label="Open account menu"
          aria-haspopup="dialog"
          onClick={() => drawer.current?.showModal()}
        >
          {icon("menu")}
        </button>
        <Link className={s.brand} href="/">
          <Image
            src="/logos/burneeys-transparent.svg"
            alt="Burneeys"
            width={165}
            height={30}
            unoptimized
          />
        </Link>
        <button
          type="button"
          className={s.bell}
          aria-label="Notifications"
          popoverTarget="account-alerts"
        >
          {icon("bell")}
        </button>
        <section
          id="account-alerts"
          popover="auto"
          aria-label="Notifications"
          className={s.alerts}
        >
          <div>
            <h2>Notifications</h2>
            <button
              type="button"
              aria-label="Close notifications"
              popoverTarget="account-alerts"
              popoverTargetAction="hide"
            >
              {icon("close")}
            </button>
          </div>
          <p>No new notifications</p>
        </section>
        <button
          className={s.desktop}
          onClick={() => go("heart")}
          aria-label="Wishlist"
        >
          {icon("heart")}
        </button>
        <button
          className={s.desktop}
          aria-label="Shopping cart"
          onClick={() => basket.current?.showModal()}
        >
          {icon("bag")}
        </button>
        <button
          className={s.online}
          aria-label="My profile"
          onClick={() => go("profile")}
        >
          {avatar}
        </button>
      </header>
      <div className={s.layout}>
        <aside id="dashboard-navigation" data-compact={compact}>
          <button
            type="button"
            className={s.fold}
            aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
            title={compact ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!compact}
            aria-controls="dashboard-navigation"
            onClick={() => setCompact((value) => !value)}
          >
            {icon("right")}
          </button>
          {navigation}
        </aside>
        <dialog
          className={s.drawer}
          ref={drawer}
          aria-label="Account menu"
          onCancel={(e) => {
            e.preventDefault();
            dismiss();
          }}
          onClick={(e) => {
            if (
              e.target === e.currentTarget &&
              e.clientX > e.currentTarget.getBoundingClientRect().right
            )
              dismiss();
          }}
        >
          <button
            className={s.close}
            aria-label="Close account menu"
            onClick={dismiss}
          >
            {icon("close")}
          </button>
          {navigation}
          <div className={s.extra}>
            <button
              onClick={() => {
                drawer.current?.close();
                basket.current?.showModal();
              }}
            >
              {icon("bag")}Shopping cart
            </button>
          </div>
        </dialog>
        <main>
          <div className={s.between}>
            <div>
              <h1 tabIndex={-1} ref={heading}>
                {tab === "overview" ? (
                  <>
                    Welcome back{first ? ", " + first : ""}
                    <span>.</span>
                  </>
                ) : (
                  pages[tab]
                )}
              </h1>
              {tab === "security" && <p>Manage sign-in methods and devices.</p>}
              {tab === "address" && (
                <p>Choose where your orders are delivered.</p>
              )}
              {tab === "overview" && (
                <p>Track orders and find your saved gadgets.</p>
              )}
            </div>
            <div className={s.accountActions}>
              <Link className={s.shop} href="/">
                Back to shop {icon("arrow")}
              </Link>
              <button
                type="button"
                className={s.exit}
                disabled={busy}
                onClick={() => askExit(true)}
              >
                {icon("exit")}
                {busy ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </div>
          {notice && <p role="status">{notice}</p>}
          {error && <p role="alert">{error}</p>}
          {tab === "overview" && (
            <>
              <div className={s.grid}>
                {order}
                <div className={s.stack}>
                  {wishlist}
                  {address}
                </div>
              </div>
              {history}
            </>
          )}
          {tab === "heart" && (
            <>
              <div className={s.savedTools}>
                <span role="status">
                  {entries.length} {entries.length === 1 ? "item" : "items"}{" "}
                  saved
                </span>
                {entries.length > 0 && (
                  <label>
                    Sort by{" "}
                    <select
                      value={sort}
                      onChange={(e) => setSort(e.target.value)}
                    >
                      <option value="recent">Recently saved</option>
                      <option value="low">Price: Low to high</option>
                      <option value="high">Price: High to low</option>
                      <option value="name">Name: A to Z</option>
                    </select>
                  </label>
                )}
              </div>
              {entries.length ? (
                <ul className={s.savedGrid}>
                  {entries.map((p) => (
                    <li key={p.id}>
                      <Link href={"/shop/" + p.id} className={s.savedProduct}>
                        <div>
                          <Gadget id={p.id} paused />
                        </div>
                        <strong>{p.title}</strong>
                        <span>Rs. {prices[p.id].toLocaleString("en-US")}</span>
                      </Link>
                      <button
                        className={s.removeSaved}
                        aria-label={"Remove " + p.title + " from wishlist"}
                        title="Remove from wishlist"
                        onClick={() => shopping.toggleSaved(p.id)}
                      >
                        {icon("heart")}
                      </button>
                      <button
                        className={s.cta}
                        onClick={() => shopping.add(p.id)}
                      >
                        {icon("bag")} Add to cart
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <section className={s.emptySaved}>
                  <h2>Your wishlist is empty</h2>
                  <p>Tap the heart on a gadget to save it here.</p>
                  <Link className={s.cta} href="/shop">
                    Shop all {icon("arrow")}
                  </Link>
                </section>
              )}
            </>
          )}
          {tab === "orders" && (
            <>
              {order}
              {history}
            </>
          )}
          {tab === "address" && <Addresses book={book} />}
          {tab === "profile" &&
            (person ? (
              <Profile
                person={person}
                update={update}
                google={google}
                link={googleLink}
              />
            ) : failed ? (
              <p role="alert">
                {failed}{" "}
                <button
                  className={s.link}
                  onClick={() => {
                    setFailed("");
                    reload((n) => n + 1);
                  }}
                >
                  Retry
                </button>
              </p>
            ) : (
              <Skeleton kind="profile" />
            ))}
          {tab === "security" && (
            <Security google={!!google} canLink={!!canLink} email={email} />
          )}
          {tab === "overview" && googleLink}
        </main>
      </div>
      {confirmExit && (
        <ConfirmDialog
          action="Sign out"
          busy={busy}
          cancel={() => askExit(false)}
          confirm={() => {
            askExit(false);
            void logout();
          }}
        />
      )}
      <Cart ref={basket} shopping={shopping} />
      <Toast />
    </div>
  );
}
