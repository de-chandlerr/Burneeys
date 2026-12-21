"use client";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import s from "./ConfirmDialog.module.css";

type Props = {
  action: "Sign out" | "Delete address";
  children?: ReactNode;
  busy: boolean;
  error?: string;
  cancel: () => void;
  confirm: () => void;
};

export default function ConfirmDialog({
  action,
  children,
  busy,
  error,
  cancel,
  confirm,
}: Props) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const safe = useRef<HTMLButtonElement>(null);
  const deleting = action === "Delete address";
  useLayoutEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    safe.current?.focus({ preventScroll: true });
    return () => modal.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={s.popup}
      aria-labelledby={id}
      aria-describedby={id + "-body"}
      onKeyDown={(event) => {
        if (event.key === "Escape") event.stopPropagation();
      }}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!busy) cancel();
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (busy || event.target !== event.currentTarget) return;
        const { top, bottom, left, right } =
          event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < left ||
          event.clientX > right ||
          event.clientY < top ||
          event.clientY > bottom
        )
          cancel();
      }}
    >
      <div className={s.heading}>
        <span className={s.mark}>
          <svg
            width="23"
            height="23"
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d={
                deleting
                  ? "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"
                  : "M11 3H4v18h7M9 12h12m-5-5 5 5-5 5"
              }
            />
          </svg>
        </span>
        <h2 id={id}>{action}?</h2>
        <button
          type="button"
          aria-label="Close confirmation"
          disabled={busy}
          onClick={cancel}
        >
          ×
        </button>
      </div>
      <div id={id + "-body"} className={s.copy}>
        {children ??
          "You’ll be signed out of Burneeys on this device and taken back to the homepage."}
      </div>
      {error && (
        <div role="alert" className={s.error}>
          {error}
        </div>
      )}
      <div className={s.buttons}>
        <button ref={safe} type="button" disabled={busy} onClick={cancel}>
          Cancel
        </button>
        <button
          className={s.confirm}
          type="button"
          disabled={busy}
          onClick={confirm}
        >
          {busy ? "Please wait…" : action}
        </button>
      </div>
    </dialog>
  );
}
