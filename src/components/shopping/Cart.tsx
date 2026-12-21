"use client";
import { useEffect, useState, type Ref, type MouseEvent } from "react";
import Link from "next/link";
import { finishes, type Shopping } from "../home/useShopping";
import { products } from "../home/products";
import { prices } from "../home/prices";
import Gadget from "../home/Gadget";
import s from "./Shopping.module.css";
const money = (n: number) => "Rs. " + n.toLocaleString("en-US");
export function Toast() {
  const [message, set] = useState("");
  useEffect(() => {
    let timer: number;
    function show(e: Event) {
      clearTimeout(timer);
      set((e as CustomEvent<string>).detail);
      timer = window.setTimeout(() => set(""), 2400);
    }
    window.addEventListener("burneeys:notice", show);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("burneeys:notice", show);
    };
  }, []);
  return (
    <div role="status" className={s.toast}>
      {message && (
        <>
          <b>✓</b>
          {message}
        </>
      )}
    </div>
  );
}
function dismissCart(dialog: HTMLDialogElement | null) {
  if (!dialog?.open || dialog.dataset.closing) return;
  if (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !dialog.animate
  ) {
    dialog.close();
    return;
  }
  const start = getComputedStyle(dialog).transform;
  dialog.dataset.closing = "true";
  const animation = dialog.animate(
    [
      { transform: start === "none" ? "translateX(0)" : start },
      { transform: "translateX(100%)" },
    ],
    { duration: 320, easing: "cubic-bezier(0.2, 0.8, 0.22, 1)" },
  );
  const finish = () => {
    delete dialog.dataset.closing;
    if (dialog.open) dialog.close();
  };
  animation.finished.then(finish, finish);
}

function close(event: MouseEvent<HTMLButtonElement>) {
  dismissCart(event.currentTarget.closest("dialog"));
}

export function Cart({
  ref,
  shopping,
}: {
  ref: Ref<HTMLDialogElement>;
  shopping: Shopping;
}) {
  const { lines, change, remove } = shopping;
  const [review, setReview] = useState(false);
  const total = lines.reduce((n, l) => n + prices[l.id] * l.quantity, 0);
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        dismissCart(event.currentTarget);
      }}
      onClick={(event) => {
        const el = event.currentTarget;
        if (event.target !== el) return;
        const { left, right, top, bottom } = el.getBoundingClientRect();
        if (
          event.clientX < left ||
          event.clientX > right ||
          event.clientY < top ||
          event.clientY > bottom
        )
          dismissCart(el);
      }}
      className={s.drawer}
      aria-label="Shopping cart"
      onClose={() => setReview(false)}
    >
      <div className={s.head}>
        <h2>Shopping cart</h2>
        <em>{count}</em>
        <button aria-label="Close cart" onClick={close}>
          ×
        </button>
      </div>
      {!count ? (
        <div className={s.empty}>
          <span>＋</span>
          <h2>Your cart is empty</h2>
          <p>Find your next gadget in Shop All.</p>
          <Link
            className={s.primary}
            href="/shop"
            onClick={(e) => {
              e.currentTarget.closest("dialog")?.close();
            }}
          >
            Shop all →
          </Link>
        </div>
      ) : (
        <>
          <div className={s.items}>
            {lines.map((l) => {
              const item = products.find((p) => p.id === l.id)!;
              const name = item.title + " " + l.finish;
              return (
                <article key={name}>
                  <div className={s.art} data-grey={l.finish === "Graphite"}>
                    <Gadget id={l.id} paused />
                  </div>
                  <div className={s.line}>
                    <div className={s.row}>
                      <h3>{item.title}</h3>
                      <button
                        aria-label={"Remove " + name}
                        onClick={() => remove(l)}
                      >
                        ×
                      </button>
                    </div>
                    <select
                      aria-label={"Finish for " + name}
                      value={l.finish}
                      onChange={(e) => change(l, e.target.value, l.quantity)}
                    >
                      {finishes.map((f) => (
                        <option key={f}>{f}</option>
                      ))}
                    </select>
                    <div className={s.row}>
                      <div className={s.step}>
                        <button
                          disabled={l.quantity === 1}
                          onClick={() => change(l, l.finish, l.quantity - 1)}
                          aria-label={"Decrease " + name}
                        >
                          −
                        </button>
                        <output>{l.quantity}</output>
                        <button
                          onClick={() => change(l, l.finish, l.quantity + 1)}
                          aria-label={"Increase " + name}
                        >
                          +
                        </button>
                      </div>
                      <b>{money(prices[l.id] * l.quantity)}</b>
                    </div>
                    <button className={s.move} onClick={() => remove(l, true)}>
                      Move to wishlist
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          <div className={s.foot}>
            <div className={s.row} aria-live="polite">
              <h3>Subtotal</h3>
              <h2>{money(total)}</h2>
            </div>
            <p>Delivery calculated at checkout</p>
            {review ? (
              <div role="status">
                Checkout is still in development. No order has been placed.
              </div>
            ) : (
              <button className={s.primary} onClick={() => setReview(true)}>
                Proceed to checkout　→
              </button>
            )}
            <button className={s.continue} onClick={close}>
              Continue shopping
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
