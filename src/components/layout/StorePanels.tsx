"use client";
import ConfirmDialog from "../account/ConfirmDialog";
import Link from "next/link";
import { useEffect, useState } from "react";
import Gadget from "../home/Gadget";
import { products } from "../home/products";
import { prices } from "../home/prices";
import type { Shopping } from "../home/useShopping";
import d from "./StorePanels.module.css";

type Session = { email: string | null; name?: string | null };
const shortcuts = [
  ["My profile", "profile"],
  ["My orders", "orders"],
  ["Wishlist", "wishlist"],
  ["Addresses", "addresses"],
  ["Security", "security"],
];

export function AccountPanel({ close }: { close: () => void }) {
  const [confirmExit, askExit] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(false);
    try {
      const response = await fetch("/api/auth/session", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) throw Error();
      window.location.replace("/");
    } catch {
      setSignOutError(true);
      setSigningOut(false);
    }
  }
  const [user, setUser] = useState<Session | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const res = await fetch("/api/auth/session", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (data.email !== null && typeof data.email !== "string")
          throw Error();
        if (!controller.signal.aborted) setUser(data);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);
  if (failed)
    return (
      <div className={d.panel}>
        <p role="alert">Couldn’t check your account.</p>
        <button
          className={d.primary}
          onClick={() => {
            setFailed(false);
            retry((a) => a + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  if (!user)
    return (
      <div className={d.panel} role="status">
        Checking your account…
      </div>
    );
  if (!user.email)
    return (
      <div className={d.panel}>
        <div className={d.hero}>
          <strong>Welcome to Burneeys</strong>
          <p>Sign in to track orders and manage your delivery details.</p>
        </div>
        <Link
          data-account-entry="true"
          className={d.primary}
          href="/auth"
          onClick={close}
        >
          Sign in or create account <span aria-hidden>→</span>
        </Link>
      </div>
    );
  return (
    <div className={d.panel}>
      <div className={d.hero}>
        <strong>{user.name?.trim() || "Welcome back"}</strong>
        <p>{user.email}</p>
      </div>
      <Link
        data-dashboard-entry="true"
        className={d.primary}
        href="/auth"
        onClick={close}
      >
        Open dashboard <span aria-hidden>→</span>
      </Link>
      <nav aria-label="Account shortcuts">
        {shortcuts.map(([label, key]) => (
          <Link
            key={key}
            data-dashboard-entry="true"
            className={d.row}
            href={"/auth?tab=" + key}
            onClick={close}
          >
            {label}
            <span aria-hidden>›</span>
          </Link>
        ))}
        <button
          className={d.exit}
          type="button"
          onClick={() => {
            setSignOutError(false);
            askExit(true);
          }}
          disabled={signingOut}
        >
          {signingOut ? "Signing out…" : "Sign out"}
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M11 3H4v18h7M9 12h12m-5-5 5 5-5 5" />
          </svg>
        </button>
      </nav>
      {confirmExit && (
        <ConfirmDialog
          action="Sign out"
          busy={signingOut}
          cancel={() => askExit(false)}
          confirm={() => void signOut()}
          error={signOutError ? "Could not sign out. Try again." : undefined}
        />
      )}
    </div>
  );
}

export function SavedPanel({
  shopping,
  close,
}: {
  shopping: Shopping;
  close: () => void;
}) {
  const [message, notify] = useState("");
  const entries = shopping.saved.flatMap((id) =>
    products.filter((p) => p.id === id),
  );
  return (
    <div className={d.panel}>
      {!entries.length ? (
        <div className={d.empty}>
          <span aria-hidden>♡</span>
          <strong>Your wishlist is empty</strong>
          <p>Tap the heart on a gadget to save it here.</p>
          <Link href="/shop" className={d.primary} onClick={close}>
            Explore gadgets →
          </Link>
        </div>
      ) : (
        <>
          {entries.map(({ id, title }) => (
            <div key={id} className={d.item}>
              <Link href={"/shop/" + id} onClick={close} className={d.product}>
                <span className={d.thumb}>
                  <Gadget id={id} paused />
                </span>
                <span>
                  {title}
                  <small>Rs. {prices[id].toLocaleString("en-US")}</small>
                </span>
              </Link>
              <div className={d.tools}>
                <button
                  onClick={() => {
                    shopping.add(id);
                    notify(title + " added to cart.");
                  }}
                >
                  Add to cart
                </button>
                <button
                  aria-label={"Remove " + title}
                  onClick={() => {
                    shopping.toggleSaved(id);
                    notify(title + " removed.");
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          <div role="status">{message}</div>
          <Link className={d.primary} href="/wishlist" onClick={close}>
            View full wishlist <span aria-hidden>→</span>
          </Link>
        </>
      )}
    </div>
  );
}
