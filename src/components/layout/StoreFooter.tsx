"use client";
import Link from "next/link";
import { chatURL } from "./WhatsApp";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import StoreLinks from "./StoreLinks";
import s from "./StoreFooter.module.css";

const notes = {
  Delivery: [
    "Delivery",
    "We plan to deliver across Sri Lanka. Delivery fees and estimated arrival times will be available before ordering opens.",
  ],
  Privacy: [
    "Privacy",
    "This storefront is a preview. Guest carts and wishlists are stored in this browser. Signing in merges them into your account so they’re available across devices. The full privacy policy is pending.",
  ],
  Terms: [
    "Terms",
    "Products and prices are examples. Orders and payments are unavailable in this preview. The full terms of sale are pending.",
  ],
};
type Topic = keyof typeof notes;

function jump(top: boolean) {
  const target = Array.from(
    document.querySelectorAll<HTMLElement>(
      top ? 'header a[aria-label="Burneeys home"]' : "#categories-title",
    ),
  ).find((el) => el.getClientRects().length > 0);
  if (target && !top) target.tabIndex = -1;
  target?.focus({ preventScroll: true });
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "instant"
    : "smooth";
  if (top) window.scrollTo({ top: 0, behavior });
  else target?.closest("section")?.scrollIntoView({ behavior, block: "start" });
}

export default function StoreFooter({
  onOpen,
}: {
  onOpen: (name: string, from: HTMLButtonElement) => void;
}) {
  const popup = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [topic, setTopic] = useState<Topic>("Delivery");
  function info(name: Topic) {
    return (
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setTopic(name);
          popup.current?.showModal();
        }}
      >
        {name}
      </button>
    );
  }
  return (
    <footer className={s.footer}>
      <div className={s.wrap}>
        <div className={s.row}>
          <div className={s.brand}>
            <Image
              unoptimized
              loading="lazy"
              className={s.logo}
              src="/logos/burneeys-transparent.svg"
              alt="Burneeys"
              width={1552}
              height={241}
            />
            <p>Unusual gadgets for curious minds.</p>
            {chatURL && (
              <a
                className={s.chatLink}
                href={chatURL}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp us ↗
              </a>
            )}
            <div className={s.social}>
              <StoreLinks />
            </div>
          </div>
          <nav className={s.links} aria-label="Footer">
            <div>
              <h3>Shop</h3>
              <Link href="/">Home</Link>
              <Link href="/shop">Shop all</Link>
              <button
                type="button"
                onClick={() => {
                  if (
                    document
                      .getElementById("categories-title")
                      ?.getClientRects().length
                  )
                    jump(false);
                  else {
                    const btn = document.getElementById("quick-category");
                    btn?.scrollIntoView({ block: "center" });
                    btn?.focus();
                    btn?.click();
                  }
                }}
              >
                Categories
              </button>
              <Link href="/wishlist">Wishlist</Link>
            </div>
            <div>
              <h3>Support</h3>
              <button
                type="button"
                onClick={(e) => onOpen("Contact us", e.currentTarget)}
              >
                Contact us
              </button>
              {info("Delivery")}
              {info("Privacy")}
              {info("Terms")}
            </div>
            <div>
              <h3>My account</h3>
              <Link href="/auth">Dashboard</Link>
              <Link href="/auth?tab=orders">My orders</Link>
              <Link href="/auth?tab=addresses">Addresses</Link>
              <Link href="/auth?tab=profile">My profile</Link>
            </div>
          </nav>
          <button
            className={s.top}
            type="button"
            aria-label="Back to top"
            onClick={() => jump(true)}
          >
            <svg
              aria-hidden="true"
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 21V3m-8 8 8-8 8 8" />
            </svg>
          </button>
        </div>
        <p className={s.copyright}>
          <span>Sri Lanka · LKR</span>
          <span>© 2026 Burneeys. All rights reserved.</span>
        </p>
      </div>
      <dialog
        ref={popup}
        aria-labelledby={title}
        className={s.popup}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div>
          <h2 id={title}>{notes[topic][0]}</h2>
          <p>{notes[topic][1]}</p>
          <button type="button" onClick={() => popup.current?.close()}>
            Close
          </button>
        </div>
      </dialog>
    </footer>
  );
}
