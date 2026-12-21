"use client";

import { useEffect, useRef } from "react";
import { WhatsAppButton } from "../layout/WhatsApp";
import s from "./Motion.module.css";

export function signalNavigation(destination: string) {
  const next = new URL(destination, window.location.href);
  if (
    next.origin !== location.origin ||
    (next.pathname === location.pathname && next.search === location.search)
  )
    return;
  window.dispatchEvent(new Event("burneeys:navigate"));
}

export default function NavigationMotion() {
  const entry = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const line = strip.current;
    const cover = entry.current;
    function clearEntry() {
      cover?.removeAttribute("data-active");
    }
    cover?.addEventListener("animationend", clearEntry);
    cover?.addEventListener("animationcancel", clearEntry);
    let animation: Animation | undefined;
    function sweep() {
      animation?.cancel();
      if (reduced.matches) return;
      animation = line?.animate(
        [
          { transform: "scaleX(0.02)", opacity: 1 },
          { transform: "scaleX(1)", opacity: 1, offset: 0.78 },
          { transform: "scaleX(1)", opacity: 0 },
        ],
        { duration: 500, easing: "ease-out" },
      );
    }
    function link(event: MouseEvent) {
      if (
        event.button !== 0 ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.metaKey ||
        event.defaultPrevented ||
        !(event.target instanceof Element)
      )
        return;
      const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
      if (
        !anchor ||
        anchor.hasAttribute("download") ||
        (anchor.target && anchor.target !== "_self")
      )
        return;
      if (anchor.dataset.accountEntry === "true" && !reduced.matches) {
        animation?.cancel();
        cover?.setAttribute("data-active", "true");
        return;
      }
      signalNavigation(anchor.href);
    }
    document.addEventListener("click", link, true);
    window.addEventListener("burneeys:navigate", sweep);
    return () => {
      cover?.removeEventListener("animationend", clearEntry);
      cover?.removeEventListener("animationcancel", clearEntry);
      clearEntry();
      document.removeEventListener("click", link, true);
      window.removeEventListener("burneeys:navigate", sweep);
      animation?.cancel();
    };
  }, []);
  return (
    <>
      <WhatsAppButton />
      <div ref={strip} aria-hidden="true" className={s.strip} />
      <div ref={entry} className={s.entry} aria-hidden="true">
        <div className={s.track}>
          <span />
          <span />
          <span />
        </div>
      </div>
    </>
  );
}
