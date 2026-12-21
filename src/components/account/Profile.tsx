"use client";
import Image from "next/image";
import { useRef, useState, type ReactNode, type FormEvent } from "react";
import s from "./Profile.module.css";
export type Customer = {
  email: string;
  name: string | null;
  phone: string | null;
  verified: boolean;
  photo: string | null;
  fallback: string | null;
  joined: string;
  version: string;
};
const icons = [
  "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
  "M3 5h18v14H3z M3 6l9 7 9-7",
  "M4 3h5l1 5-3 2q2 5 7 7l2-3 5 1v5Q5 23 3 5Z",
  "M3 5h18v16H3ZM7 3v5m10-5v5M3 10h18",
  "M4 16L17 3l4 4L8 20l-5 1ZM14 6l4 4",
  "M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
];
function icon(i: number) {
  return (
    <svg
      width="20"
      height="20"
      aria-hidden
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={icons[i]} />
    </svg>
  );
}
function face(photo: string | null, name: string, email: string) {
  return photo ? (
    <Image
      width={110}
      height={110}
      unoptimized
      referrerPolicy="no-referrer"
      src={photo}
      alt=""
    />
  ) : (
    (name.trim() || email)
      .split(/\s+/)
      .slice(0, 2)
      .map((x) => Array.from(x)[0])
      .join("")
      .toUpperCase()
  );
}
export default function Profile({
  person: p,
  update,
  google,
  link,
}: {
  person: Customer;
  update: (p: Customer) => void;
  google?: boolean;
  link: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    file = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(""),
    [phone, setPhone] = useState(""),
    [photo, setPhoto] = useState<string | null | undefined>(undefined);
  const [issue, error] = useState(""),
    [busy, pending] = useState(false),
    [saved, success] = useState(false);
  const joined = new Date(p.joined);
  const date = (day: boolean) =>
    joined.toLocaleDateString("en-GB", {
      timeZone: "Asia/Colombo",
      month: "long",
      year: "numeric",
      ...(day ? { day: "numeric" } : {}),
    });
  function open() {
    setName(p.name || "");
    setPhone(p.phone || "");
    setPhoto(undefined);
    error("");
    success(false);
    dialog.current?.showModal();
  }
  function upload(f?: File) {
    if (!f) return;
    if (f.size > 5 * 1024 * 1024 || !/^image\/(png|webp|jpeg)$/.test(f.type)) {
      error("Choose a JPG, PNG or WebP up to 5 MB.");
      return;
    }
    const reader = new FileReader();
    pending(true);
    error("");
    reader.onload = () => setPhoto(String(reader.result));
    reader.onerror = () => error("Unable to read this file.");
    reader.onloadend = () => pending(false);
    reader.readAsDataURL(f);
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    pending(true);
    error("");
    try {
      const r = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          photo,
          email: p.email,
          version: p.version,
        }),
      });
      const result = await r.json();
      if (!r.ok) {
        error(result.error || "Please try again.");
        return;
      }
      update(result);
      dialog.current?.close();
      success(true);
    } catch {
      error("Unable to save. Check your connection.");
    } finally {
      pending(false);
    }
  }
  const rows = [
    ["Full name", p.name || "Add your name"],
    ["Email address", p.email, "Verified"],
    [
      "Phone number",
      p.phone || "Add a number",
      p.phone ? (p.verified ? "Verified" : "Unverified") : "",
    ],
    ["Joined", date(true)],
  ];
  const preview = photo === undefined ? p.photo : photo;
  return (
    <div className={s.profile}>
      <div className={s.sky}>
        <div className={s.identity}>
          <button
            className={s.photo}
            onClick={open}
            aria-label="Edit profile photo"
          >
            <span>{face(p.photo || p.fallback, p.name || "", p.email)}</span>
            <b>{icon(5)}</b>
          </button>
          <div>
            <h2>{p.name || "My account"}</h2>
            <p>Member since {date(false)}</p>
          </div>
          <button className={s.edit} onClick={open}>
            {icon(4)} Edit profile
          </button>
        </div>
      </div>
      {saved && <p role="status">Profile updated.</p>}
      <div className={s.twins}>
        <section>
          <h2>Personal information</h2>
          {rows.map(([label, value, badge], i) => (
            <div className={s.detail} key={label}>
              <i>{icon(i)}</i>
              <div>
                <small>{label}</small>
                <strong>{value}</strong>
              </div>
              {badge && (
                <em
                  className={badge === "Verified" ? s.Verified : s.Unverified}
                >
                  {badge}
                </em>
              )}
            </div>
          ))}
        </section>
        <section>
          <h2>Connected accounts</h2>
          <div className={s.detail + " " + s.service}>
            <i>G</i>
            <div>
              <strong>Google</strong>
              <small>{google ? p.email : "Not connected"}</small>
            </div>
            {google && <em className={s.Verified}>Linked</em>}
          </div>
          {!google && link}
        </section>
      </div>
      <dialog
        ref={dialog}
        className={s.editor}
        aria-label="Edit profile"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <form onSubmit={save}>
          <div className={s.between}>
            <h2>Edit profile</h2>
            <button
              type="button"
              disabled={busy}
              aria-label="Close"
              onClick={() => dialog.current?.close()}
            >
              ✕
            </button>
          </div>
          <div className={s.body}>
            <div className={s.sample}>
              {face(preview || p.fallback, name, p.email)}
            </div>
            <input
              type="file"
              hidden
              ref={file}
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <div className={s.actions}>
              <button
                type="button"
                disabled={busy}
                onClick={() => file.current?.click()}
              >
                Upload photo
              </button>
              <button
                type="button"
                disabled={busy || !preview}
                onClick={() => {
                  setPhoto(null);
                  error("");
                }}
              >
                Remove
              </button>
            </div>
            <small>JPG, PNG or WebP · Up to 5 MB</small>
            <label>
              Full name
              <input
                autoComplete="name"
                required
                maxLength={80}
                value={name}
                disabled={busy}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Email address
              <input value={p.email} readOnly />
            </label>
            <small>Changing your email requires verification.</small>
            <label>
              Phone number
              <input
                type="tel"
                autoComplete="tel"
                value={phone}
                disabled={busy}
                placeholder="077 000 0000"
                maxLength={24}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
            <small>Changing your number resets phone verification.</small>
          </div>
          {issue && (
            <div className={s.issue} role="alert">
              {issue}
            </div>
          )}
          <div className={s.bottom}>
            <button
              type="button"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button className={s.edit} disabled={busy}>
              {busy ? "Please wait…" : "Save changes"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
