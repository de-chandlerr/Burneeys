"use client";
import ConfirmDialog from "./ConfirmDialog";
import { useState, useRef, useEffect, type FormEvent } from "react";
import { districts, parseAddress, type Place } from "../../lib/delivery";
import s from "./Addresses.module.css";

const url = "/api/account/addresses";
export function useAddresses() {
  const [rows, setRows] = useState<Place[] | null>(null);
  const [failure, fail] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const r = await fetch(url, {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await r.json();
        if (!controller.signal.aborted) {
          if (!r.ok || !Array.isArray(data.addresses))
            fail(data.error || "Unable to load addresses.");
          else setRows(data.addresses);
        }
      } catch {
        if (!controller.signal.aborted) fail("Unable to load addresses.");
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);
  function retry() {
    fail("");
    setAttempt((a) => a + 1);
  }
  return { rows, setRows, failure, retry };
}
type Book = ReturnType<typeof useAddresses>;
export function AddressSummary({ book }: { book: Book }) {
  const first = book.rows?.[0];
  return book.failure ? (
    <div role="alert">
      {book.failure}{" "}
      <button className={s.link} onClick={book.retry}>
        Retry
      </button>
    </div>
  ) : !book.rows ? (
    <p role="status">Loading addresses…</p>
  ) : first ? (
    <div>
      <strong>
        {first.label} · {first.recipientName}
      </strong>
      <p>
        {[first.line1, first.line2, first.city, first.postalCode]
          .filter(Boolean)
          .join(", ")}
      </p>
    </div>
  ) : (
    <p>No delivery address saved yet.</p>
  );
}
function pin() {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.8"
    >
      <path d="M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}
export default function Addresses({ book }: { book: Book }) {
  const { rows, setRows } = book;
  const dialog = useRef<HTMLDialogElement>(null);
  const [revision, renew] = useState(0);
  const [target, setTarget] = useState<Place>();
  const [province, choose] = useState("");
  const [deleting, remove] = useState(false);
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const [notice, say] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => say(""), 2350);
    return () => window.clearTimeout(timeout);
  }, [notice]);
  function open(place?: Place, del = false) {
    renew((v) => v + 1);
    setTarget(place);
    remove(del);
    choose(place?.province || "");
    fail("");
    say("");
    if (del) return;
    dialog.current?.showModal();

    requestAnimationFrame(() => {
      const d = dialog.current;

      d?.querySelector("input")?.focus({ preventScroll: true });
      d?.querySelector("div[data-body]")?.scrollTo(0, 0);
    });
  }
  function close() {
    const d = dialog.current;
    if (!d?.open || d.dataset.closing) return;
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) {
      d.close();
      return;
    }
    d.dataset.closing = "1";
    const done = () => {
      delete d.dataset.closing;
      d.close();
    };
    d.animate(
      [
        { transform: getComputedStyle(d).transform },
        { transform: "translateX(100%)" },
      ],
      { duration: 320, easing: "cubic-bezier(.2,.8,.22,1)" },
    ).finished.then(done, done);
  }
  async function change(action: string, place?: Place, values: object = {}) {
    if (busy) return;
    wait(true);
    fail("");
    say("");
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          action,
          id: place?.id,
          version: place?.updatedAt,
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.addresses)) {
        fail(data.error || "Please try again.");
        return;
      }
      setRows(data.addresses);
      say(
        action === "default"
          ? "Default address updated."
          : action === "delete"
            ? "Address deleted."
            : "Address saved.",
      );
      if (action === "delete") remove(false);
      else close();
    } catch {
      fail("Unable to save changes. Check your connection.");
    } finally {
      wait(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values = Object.fromEntries(form);
    const parsed = parseAddress(values);
    if (!parsed.data) {
      fail(parsed.error || "Check your address.");
      return;
    }
    void change(target ? "edit" : "create", target, {
      ...parsed.data,
      isDefault: form.has("primary"),
    });
  }
  if (!rows) return <AddressSummary book={book} />;
  const primary = rows.length === 0 || target?.id === rows[0]?.id;
  return (
    <div className={s.book}>
      <button className={s.add} disabled={busy} onClick={() => open()}>
        ＋ Add address
      </button>
      {notice && (
        <div role="status" className={s.notice}>
          <div>
            <span>{notice}</span>
          </div>
        </div>
      )}
      {error && !deleting && (
        <div role="alert" className={s.error}>
          {error}
        </div>
      )}
      <div className={s.grid}>
        {rows.map((a, i) => (
          <div className={s.card} key={a.id}>
            <div className={s.top}>
              <div className={s.title}>
                <i>{pin()}</i>
                {a.label}
              </div>
              {i === 0 ? (
                <span>Default</span>
              ) : (
                <button disabled={busy} onClick={() => change("default", a)}>
                  Set as default
                </button>
              )}
            </div>
            <div className={s.where}>
              <strong>{a.recipientName}</strong>
              {a.line1}
              {a.line2 && (
                <>
                  <br />
                  {a.line2}
                </>
              )}
              <br />
              {a.city} {a.postalCode} · {a.district}, {a.province}
              <small>
                {a.phone.replace(/^\+947(\d)(\d{3})(\d{4})$/, "07$1 $2 $3")}
              </small>
            </div>
            <div className={s.options}>
              <button disabled={busy} onClick={() => open(a)}>
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M4 16L17 3l4 4L8 20l-5 1ZM14 6l4 4" />
                </svg>
                Edit
              </button>
              <button disabled={busy} onClick={() => open(a, true)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
      {!rows.length && (
        <div className={s.empty}>
          {pin()}
          <strong>No saved addresses yet</strong>Use Add address to save your
          first delivery address.
        </div>
      )}
      {deleting && target && (
        <ConfirmDialog
          action="Delete address"
          busy={busy}
          error={error}
          cancel={() => {
            remove(false);
            fail("");
          }}
          confirm={() => void change("delete", target)}
        >
          Remove <strong>{target.label}</strong> at {target.line1},{" "}
          {target.city} from your saved addresses?
          {primary && rows.length > 1 && (
            <p>
              <strong>{rows[1].label}</strong> will become your default address.
            </p>
          )}
        </ConfirmDialog>
      )}
      <dialog
        ref={dialog}
        className={s.drawer}
        aria-labelledby="address-heading"
        onCancel={(e) => {
          e.preventDefault();
          if (!busy) close();
        }}
        onClick={(e) => {
          if (
            !busy &&
            e.target === e.currentTarget &&
            e.clientX < e.currentTarget.getBoundingClientRect().left
          )
            close();
        }}
      >
        <form key={revision} onSubmit={submit}>
          <div className={s.bar}>
            <h2 id="address-heading">
              {target ? "Edit address" : "Add address"}
            </h2>
            <button
              type="button"
              aria-label="Close"
              disabled={busy}
              onClick={close}
            >
              ×
            </button>
          </div>
          <div className={s.body} data-body="">
            <small>Delivery within Sri Lanka</small>
            <label>
              Address label
              <input
                required
                name="label"
                maxLength={28}
                defaultValue={target?.label}
                placeholder="Home, Work or another label"
              />
            </label>
            <label>
              Recipient name
              <input
                required
                name="recipientName"
                autoComplete="shipping name"
                maxLength={80}
                defaultValue={target?.recipientName}
              />
            </label>
            <label>
              Mobile number
              <input
                name="phone"
                type="tel"
                autoComplete="shipping tel"
                required
                maxLength={24}
                placeholder="077 000 0000"
                defaultValue={target?.phone}
              />
            </label>
            <label>
              House number and street
              <input
                name="line1"
                autoComplete="shipping address-line1"
                required
                maxLength={150}
                defaultValue={target?.line1}
              />
            </label>
            <label>
              Apartment or floor (optional)
              <input
                name="line2"
                autoComplete="shipping address-line2"
                maxLength={120}
                defaultValue={target?.line2 || ""}
              />
            </label>
            <div className={s.pair}>
              <label>
                Province
                <select
                  required
                  name="province"
                  value={province}
                  onChange={(e) => choose(e.target.value)}
                >
                  <option value="">Select</option>
                  {Object.keys(districts).map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
              <label>
                District
                <select
                  key={province}
                  required
                  disabled={!province}
                  name="district"
                  defaultValue={
                    province === target?.province ? target?.district : ""
                  }
                >
                  <option value="">Select</option>
                  {(districts[province] || []).map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className={s.pair}>
              <label>
                City or town
                <input
                  required
                  name="city"
                  autoComplete="shipping address-level2"
                  maxLength={80}
                  defaultValue={target?.city}
                />
              </label>
              <label>
                Postal code
                <input
                  name="postalCode"
                  autoComplete="shipping postal-code"
                  placeholder="Optional"
                  inputMode="numeric"
                  pattern="[0-9]{5}"
                  maxLength={5}
                  defaultValue={target?.postalCode || ""}
                />
              </label>
            </div>
            <label className={s.check}>
              <input
                name="primary"
                type="checkbox"
                defaultChecked={primary}
                disabled={primary}
              />
              Use as my default delivery address
            </label>
          </div>
          {error && (
            <div className={s.error} role="alert">
              {error}
            </div>
          )}
          <div className={s.footer}>
            <button type="button" disabled={busy} onClick={close}>
              Cancel
            </button>
            <button disabled={busy} className={s.add}>
              {busy
                ? "Please wait…"
                : target
                  ? "Save changes"
                  : "Save address"}{" "}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
