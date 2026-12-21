"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { passwordHint } from "../../lib/auth/policy";
import s from "./Security.module.css";
type Device = {
  id: string;
  device: string | null;
  current: boolean;
  expires: string;
};
type Settings = { devices: Device[]; hasPassword: boolean };
type Intent =
  { action: "one"; device: Device } | { action: "others" | "password" };
const paths = {
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
  pc: "M3 4h18v13H3zM8 21h8M12 17v4",
  phone: "M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2M11 19h2",
  google: "M21 12h-8m8 0a9 9 0 1 1-3-6.7",
};
function icon(k: keyof typeof paths) {
  return (
    <span className={s.icon}>
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={paths[k]} />
      </svg>
    </span>
  );
}
const url = "/api/account/security";
async function request(body?: object, signal?: AbortSignal) {
  const res = await fetch(url, {
    cache: "no-store",
    signal,
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Please try again.");
  return data;
}
function message(e: unknown) {
  return e instanceof Error ? e.message : "Please try again.";
}
export default function Security({
  email,
  google,
  canLink,
}: {
  email: string;
  google: boolean;
  canLink: boolean;
}) {
  const [settings, set] = useState<Settings | null>(null),
    [error, fail] = useState(""),
    [refresh, retry] = useState(0),
    [intent, open] = useState<Intent | null>(null),
    [notice, say] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    request(undefined, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) set(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted) fail(message(e));
      });
    return () => controller.abort();
  }, [refresh]);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => say(""), 3000);
      return () => clearTimeout(t);
    }
  }, [notice]);
  if (error)
    return (
      <section role="alert">
        {error}{" "}
        <button
          className={s.action}
          onClick={() => {
            fail("");
            retry((v) => v + 1);
          }}
        >
          Retry
        </button>
      </section>
    );
  if (!settings)
    return <section role="status">Loading security settings…</section>;
  const { hasPassword, devices } = settings;
  function done(task: Intent) {
    set({
      hasPassword: hasPassword || task.action === "password",
      devices: devices.filter((d) =>
        task.action === "one" ? d.id !== task.device.id : d.current,
      ),
    });
    open(null);
    say(
      task.action === "password"
        ? "Password saved. Other sessions signed out."
        : task.action === "one"
          ? "Device signed out."
          : "Other devices signed out.",
    );
  }
  return (
    <>
      {notice && (
        <div role="status" className={s.notice}>
          {notice}
        </div>
      )}
      <section className={s.box}>
        <h2>Sign-in methods</h2>
        <div className={s.row}>
          {icon("lock")}
          <div>
            <b>Password</b>
            <small>{hasPassword ? "••••••••••" : "Not set"}</small>
          </div>
          <button
            className={s.action}
            aria-label={hasPassword ? "Change password" : "Set password"}
            onClick={() => open({ action: "password" })}
          >
            {hasPassword ? "Change" : "Set password"} <span aria-hidden>›</span>
          </button>
        </div>
        <div className={s.row}>
          {icon("google")}
          <div>
            <b>Google</b>
            <small>
              {google
                ? "Linked to your account"
                : canLink
                  ? "Use Google to sign in"
                  : "Linking unavailable"}
            </small>
          </div>
          {google ? (
            <span className={s.tag}>Linked</span>
          ) : canLink ? (
            <form action="/api/auth/google?intent=link" method="post">
              <button className={s.action}>Link Google</button>
            </form>
          ) : null}
        </div>
      </section>
      <section className={s.box}>
        <h2>
          Signed-in devices <span className={s.count}>{devices.length}</span>
        </h2>
        {devices.map((d) => {
          const [label, browser] = d.device?.split(" · ") ?? [
            "Earlier session",
            "Browser unknown",
          ];
          return (
            <div key={d.id} className={s.row}>
              {icon(/Android|iPhone|iPad/.test(label) ? "phone" : "pc")}
              <div>
                <b>{label}</b>
                <small>
                  {browser} · Expires{" "}
                  {new Date(d.expires).toLocaleString("en-GB", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </small>
              </div>
              {d.current ? (
                <span className={s.tag}>This device</span>
              ) : (
                <button
                  className={s.red}
                  onClick={() => open({ action: "one", device: d })}
                >
                  Sign out
                </button>
              )}
            </div>
          );
        })}
        {devices.length > 1 && (
          <div className={s.bottom}>
            <button
              className={s.red}
              onClick={() => open({ action: "others" })}
            >
              Sign out of other devices
            </button>
          </div>
        )}
      </section>
      {intent && (
        <Prompt
          task={intent}
          done={done}
          email={email}
          hasPassword={hasPassword}
          close={() => open(null)}
        />
      )}
    </>
  );
}
function Prompt({
  task,
  done,
  email,
  hasPassword,
  close,
}: {
  task: Intent;
  done: (t: Intent) => void;
  email: string;
  hasPassword: boolean;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [password, setPassword] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [sent, mark] = useState(false);
  const editing = task.action === "password",
    setup = editing && !hasPassword;
  const title = editing
    ? hasPassword
      ? "Change password"
      : "Set password"
    : task.action === "one"
      ? "Sign out this device?"
      : "Sign out other devices?";
  const warning = passwordHint(password);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  async function send() {
    if (busy) return;
    wait(true);
    fail("");
    try {
      await request({ action: "send" });
      mark(true);
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    if (editing && (warning || password !== form.get("confirm")))
      return fail(warning || "Passwords do not match.");
    wait(true);
    fail("");
    try {
      await request(
        editing
          ? {
              action: "password",
              mode: setup ? "setup" : "change",
              current: form.get("current"),
              code: form.get("code"),
              password,
            }
          : {
              action: task.action,
              id: task.action === "one" ? task.device.id : undefined,
            },
      );
      done(task);
    } catch (e) {
      fail(message(e));
      wait(false);
    }
  }
  return (
    <dialog
      className={s.dialog}
      ref={ref}
      aria-labelledby="security-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onClick={(e) => {
        if (!busy && e.currentTarget === e.target) close();
      }}
    >
      <form onSubmit={submit}>
        <h2 id="security-title">{title}</h2>
        {editing ? (
          <>
            {setup ? (
              <>
                <p>Verify {email} before setting your first password.</p>
                <button
                  type="button"
                  className={s.action}
                  disabled={busy}
                  onClick={send}
                >
                  {sent ? "Resend code" : "Send email code"}
                </button>
                {sent && (
                  <label>
                    Email code · expires in 5 minutes
                    <input
                      name="code"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      autoComplete="one-time-code"
                      required
                    />
                  </label>
                )}
              </>
            ) : (
              <label>
                Current password
                <input
                  autoComplete="current-password"
                  name="current"
                  type="password"
                  required
                  maxLength={128}
                />
              </label>
            )}
            <label>
              New password
              <input
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                maxLength={128}
                required
              />
            </label>
            <div
              className={s.meter}
              data-score={
                !password ? 0 : warning ? 1 : password.length < 16 ? 2 : 3
              }
            >
              <i />
              <i />
              <i />
            </div>
            <small aria-live="polite">
              {warning ||
                (password.length < 16
                  ? "Meets requirements"
                  : "Long enough · use a unique password")}
            </small>
            <label>
              Confirm new password
              <input
                autoComplete="new-password"
                name="confirm"
                type="password"
                maxLength={128}
                required
              />
            </label>
            <p>Saving signs you out on other devices.</p>
          </>
        ) : (
          <p>
            {task.action === "one"
              ? "End the " + (task.device.device || "earlier") + " session?"
              : "End all other sessions?"}{" "}
            You’ll stay signed in here.
          </p>
        )}
        {error && <div role="alert">{error}</div>}
        <div className={s.actions}>
          <button type="button" disabled={busy} onClick={close}>
            Cancel
          </button>
          <button
            className={editing ? s.save : s.confirm}
            type="submit"
            disabled={busy || (setup && !sent)}
          >
            {busy ? "Please wait…" : editing ? "Save password" : "Sign out"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
