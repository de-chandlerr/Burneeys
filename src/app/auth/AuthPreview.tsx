"use client";
import Image from "next/image";
import Link from "next/link";
import { useState, useRef, useEffect, type FormEvent } from "react";
import Gadget from "../../components/home/Gadget";
import s from "./Auth.module.css";

import { passwordHint } from "../../lib/auth/policy";
type Ticket = { id: string };
async function register(data: Record<string, string>, recovery = false) {
  const response = await fetch(
    recovery ? "/api/auth/recovery" : "/api/auth/register",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    },
  );
  const result = await response.json().catch(() => null);
  if (!response.ok || !result)
    throw new Error(result?.error || "Request failed. Try again.");
  return result;
}
type Mode = "login" | "join" | "recover" | "verify" | "reset" | "done";
type Channel = "Email" | "SMS";
function Verify({
  initial,
  recovery,
  next,
  back,
}: {
  initial: Ticket | null;
  recovery: boolean;
  next: (token: string) => void;
  back: () => void;
}) {
  const [digits, set] = useState<string[]>(Array(6).fill("")),
    [result, mark] = useState(""),
    [time, tick] = useState(30),
    grant = useRef("");
  const [ticket, update] = useState(initial);
  const [waiting, wait] = useState(false);
  const [message, say] = useState("");
  async function challenge(action: "resend" | "verify") {
    if (!ticket || waiting || result) return;
    wait(true);
    say("");
    try {
      const data = await register(
        {
          action,
          id: ticket.id,
          code: digits.join(""),
        },
        recovery,
      );
      if (action === "verify") {
        if (recovery && typeof data.token === "string")
          grant.current = data.token;
        else if (recovery || data.created !== true)
          throw new Error("Verification failed.");
        mark("good");
      } else {
        update(data);
        say("Use the latest code if you receive an email.");
        tick(30);
        set(Array(6).fill(""));
        refs.current[0]?.focus();
      }
    } catch (e) {
      say(e instanceof Error ? e.message : "Try again.");
      if (action === "verify") mark("bad");
    } finally {
      wait(false);
    }
  }
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => {
    refs.current[0]?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (time) {
      const timer = setTimeout(() => tick(time - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [time]);
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => {
      if (result === "good") next(grant.current);
      else {
        set(Array(6).fill(""));
        mark("");
        refs.current[0]?.focus();
      }
    }, 1450);
    return () => clearTimeout(timer);
  }, [result, next]);
  function enter(i: number, str: string) {
    if (result || waiting) return;
    const copy = [...digits];
    const clean = str.replace(/\D/g, "").slice(0, 6);
    if (clean.length === 6) i = 0;
    if (!clean) copy[i] = "";
    for (let j = 0; j < clean.length && i + j < 6; j++) copy[i + j] = clean[j];
    set(copy);
    refs.current[Math.min(5, i + clean.length)]?.focus();
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (digits.every(Boolean)) void challenge("verify");
      }}
    >
      <h1>Check your email</h1>
      <p>
        {recovery
          ? "If this email belongs to a verified account, we’ll send a six-digit code."
          : "Enter the six-digit code we emailed you."}{" "}
        It expires in 5 minutes. Check your spam folder too.
      </p>
      <div className={s.boxes} data-result={result}>
        {digits.map((d, i) => (
          <label key={i} style={{ animationDelay: i * 85 + "ms" }}>
            <input
              aria-label={"Digit " + (i + 1)}
              inputMode="numeric"
              autoComplete={i ? "off" : "one-time-code"}
              value={d}
              readOnly={!!result || waiting}
              ref={(el) => {
                refs.current[i] = el;
              }}
              onFocus={(e) => e.target.select()}
              onPaste={(e) => {
                e.preventDefault();
                enter(i, e.clipboardData.getData("text"));
              }}
              onChange={(e) =>
                enter(
                  i,
                  e.target.value.length === 2
                    ? e.target.value.slice(-1)
                    : e.target.value,
                )
              }
              onKeyDown={(e) => {
                if (result || waiting) return;
                if (e.key === "Backspace" && !d && i) {
                  e.preventDefault();
                  enter(i - 1, "");
                }
                if (e.key === "ArrowLeft" || e.key === "ArrowRight")
                  refs.current[i + (e.key === "ArrowLeft" ? -1 : 1)]?.focus();
              }}
            />
            {result === "bad" && (
              <span style={{ animationDelay: i * 85 + "ms" }}>{d}</span>
            )}
          </label>
        ))}
      </div>
      <div role="status" className={s.error}>
        {message || (result === "bad" ? "Wrong code. Try again." : "")}
      </div>
      <button
        className={s.primary}
        disabled={waiting || !digits.every(Boolean) || !!result}
        data-ok={result === "good"}
      >
        {result === "good" ? <b>✓ Verified</b> : "Verify"}
      </button>
      <footer>
        <button
          type="button"
          disabled={waiting || !!time || !!result}
          onClick={() => void challenge("resend")}
        >
          Resend code{time ? " in 0:" + String(time).padStart(2, "0") : ""}
        </button>{" "}
        ·{" "}
        <button type="button" disabled={waiting || !!result} onClick={back}>
          Back
        </button>
      </footer>
    </form>
  );
}
export default function AuthPreview() {
  const [mode, setMode] = useState<Mode>("login"),
    [signup, setSignup] = useState(false),
    [recover, setRecover] = useState(false),
    [pass, password] = useState(""),
    [show, reveal] = useState(false),
    [err, error] = useState(""),
    [fall, breakField] = useState(0),
    [channel, choose] = useState<Channel>("Email"),
    [id, identify] = useState(""),
    [phone, number] = useState(""),
    [busy, lock] = useState(false);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [sending, send] = useState(false);
  const [account, setAccount] = useState<string | null | undefined>(undefined);
  const [profile, setProfile] = useState<{
    name?: string;
    image?: string;
    google?: boolean;
    canLink?: boolean;
  }>({});
  const [notice, message] = useState("");
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get("google");
    const notices: Record<string, string> = {
      existing:
        "This email already has a Burneeys account. Sign in with your password, open My account, then choose Link Google.",
      mismatch:
        "Use the Google account with the same email as your customer account.",
      retry: "Google sign-in could not finish. Please try again.",
      cancel: "Google sign-in cancelled.",
      config: "Check Google settings in .env.local and restart Next.js.",
      linked: "Google account linked.",
    };
    const noticeText =
      result && Object.hasOwn(notices, result) ? notices[result] : "";
    let request: AbortController | undefined;
    async function refresh() {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      try {
        const res = await fetch("/api/auth/session", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!controller.signal.aborted) {
          setAccount(data.email);
          setProfile(data);
          message(noticeText);
          setOffline(false);
        }
      } catch {
        if (!controller.signal.aborted) setOffline(true);
      }
    }
    void refresh();
    window.addEventListener("pageshow", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      request?.abort();
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  async function logout() {
    send(true);
    error("");
    try {
      const res = await fetch("/api/auth/session", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error();
      window.location.replace("/auth");
    } catch {
      error("Could not sign out. Try again.");
      send(false);
    }
  }
  const token = useRef("");
  const warning = passwordHint(pass);
  const join = mode === "join",
    login = mode === "login",
    forgot = mode === "recover";
  const input = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  function later(fn: () => void, t: number) {
    timers.current.push(window.setTimeout(fn, t));
  }
  function go(m: Mode) {
    if (m !== "reset") token.current = "";
    error("");
    reveal(false);
    password("");
    breakField(0);
    setMode(m);
  }
  function swap() {
    if (busy || sending || fall) return;
    const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
    lock(true);
    setSignup(!signup);
    choose("Email");
    setRecover(false);
    identify("");
    number("");
    later(() => go(signup ? "login" : "join"), reduced ? 0 : 405);
    later(() => lock(false), reduced ? 0 : 920);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || sending || fall) return;
    if (login) {
      send(true);
      error("");
      try {
        const response = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: id, password: pass }),
        });
        if (response.ok) {
          window.location.replace("/");
          return;
        }
        if (response.status !== 401) {
          error(
            response.status === 429
              ? "Too many attempts. Try again later."
              : "Unable to sign in. Try again.",
          );
          return;
        }
      } catch {
        error("Unable to sign in. Try again.");
        return;
      } finally {
        send(false);
      }
    }
    if (login || (!forgot && warning)) {
      error(login ? "Incorrect email or password." : warning);
      breakField(Math.max(1, Math.min(pass.length, 16)));
      reveal(false);
      later(() => {
        password("");
        breakField(0);
        input.current?.focus();
      }, 1300);
      return;
    }
    if (forgot || mode === "reset") {
      send(true);
      error("");
      try {
        if (forgot) {
          setTicket(await register({ action: "start", email: id }, true));
          setRecover(true);
          go("verify");
        } else {
          const data = await register(
            { action: "finish", token: token.current, password: pass },
            true,
          );
          if (!data.changed) throw new Error("Could not reset password.");
          go("done");
        }
      } catch (e) {
        error(e instanceof Error ? e.message : "Request failed. Try again.");
      } finally {
        send(false);
      }
      return;
    }
    if (join) {
      send(true);
      error("");
      try {
        setTicket(
          await register({
            action: "start",
            channel,
            email: id,
            phone,
            password: pass,
          }),
        );
      } catch (e) {
        error(e instanceof Error ? e.message : "Registration unavailable.");
        return;
      } finally {
        send(false);
      }
    }
    setRecover(false);
    go("verify");
  }
  return (
    <main className={s.page} data-right={signup}>
      <form
        id="burneeys-google"
        hidden
        action="/api/auth/google"
        method="post"
      />
      <nav>
        <Link href="/">← Back to shop</Link>
        <span>Burneeys account</span>
      </nav>
      <section className={s.card} data-right={signup} data-busy={busy}>
        <div className={s.wave} />
        <div className={s.art}>
          <div className={s.logo} role="img" aria-label="Burneeys" />
          <div className={s.greeting}>
            <h2>{signup ? "Hello, friend." : "Welcome back."}</h2>
            <p>
              {signup
                ? "Save your favourites and track orders."
                : "Your gadgets are waiting."}
            </p>
          </div>
          {["clock", "hourglass", "visualizer"].map((id) => (
            <div key={id} className={s[id]}>
              <Gadget id={id} paused />
            </div>
          ))}
        </div>
        <div
          className={s.panel}
          data-left={join || (!login && signup && !busy)}
        >
          {offline ? (
            <div>
              <h1>Account unavailable</h1>
              <button
                className={s.primary}
                onClick={() => window.location.reload()}
              >
                Try again
              </button>
            </div>
          ) : account === undefined ? (
            <p role="status">Checking your session…</p>
          ) : account ? (
            <div>
              <h1>My account</h1>
              {profile.image && (
                <Image
                  unoptimized
                  src={profile.image}
                  referrerPolicy="no-referrer"
                  width={58}
                  height={58}
                  alt=""
                  style={{ borderRadius: "50%" }}
                />
              )}
              {profile.name && <p>{profile.name}</p>}
              {notice && <p role="status">{notice}</p>}
              {profile.google && !notice && <p>Google account linked</p>}
              <p style={{ overflowWrap: "anywhere" }}>Signed in as {account}</p>
              {err && <p role="alert">{err}</p>}
              {profile.canLink && (
                <form method="post" action="/api/auth/google?intent=link">
                  <button disabled={sending} className={s.google}>
                    <b>G</b>Link Google
                  </button>
                </form>
              )}
              <button className={s.primary} disabled={sending} onClick={logout}>
                {sending ? "Signing out…" : "Sign out"}
              </button>
            </div>
          ) : mode === "verify" ? (
            <Verify
              initial={ticket}
              recovery={recover}
              next={(value) => {
                token.current = value;
                go(recover ? "reset" : "done");
              }}
              back={() => go(recover ? "recover" : "join")}
            />
          ) : mode === "done" ? (
            <div>
              <h1>{signup ? "Account created" : "Password changed"}</h1>
              <p>
                {signup
                  ? "Email verified. You can now sign in."
                  : "You’ve been signed out on all devices. Sign in with your new password."}
              </p>
              <button
                className={s.primary}
                onClick={() => {
                  if (signup) swap();
                  else {
                    identify("");
                    setRecover(false);
                    go("login");
                  }
                }}
              >
                Back to sign in
              </button>
            </div>
          ) : (
            <form key={mode} autoComplete="off" onSubmit={submit}>
              <h1>
                {login
                  ? "Sign in"
                  : join
                    ? "Create account"
                    : forgot
                      ? "Forgot password?"
                      : "Reset password"}
              </h1>
              {join && (
                <p>Use your Resend account email and a unique test password.</p>
              )}
              {login && (
                <p role="status">
                  {notice || "Use your verified email address and password."}
                </p>
              )}
              {forgot && <p>Enter your verified email to request a code.</p>}
              {mode !== "reset" && (!forgot || channel === "Email") && (
                <label>
                  Email address
                  <input
                    required
                    type="email"
                    autoComplete={login ? "username" : "email"}
                    placeholder="you@example.com"
                    readOnly={sending}
                    value={id}
                    onChange={(e) => identify(e.target.value)}
                  />
                </label>
              )}
              {(join || (forgot && channel === "SMS")) && (
                <label>
                  Phone number
                  <input
                    type="tel"
                    required
                    readOnly={sending}
                    value={phone}
                    placeholder="+94 77 000 0000"
                    onChange={(e) => number(e.target.value)}
                  />
                </label>
              )}
              {!forgot && (
                <>
                  <label htmlFor="auth-pass">
                    {mode === "reset" ? "New password" : "Password"}
                  </label>
                  <div
                    className={s.password}
                    data-fall={!!fall}
                    data-strong={!login && !warning}
                    data-weak={!login && !!pass && warning.startsWith("Common")}
                  >
                    <input
                      id="auth-pass"
                      aria-describedby="pass-feedback"
                      ref={input}
                      required
                      readOnly={sending || !!fall}
                      type={show ? "text" : "password"}
                      autoComplete={login ? "current-password" : "new-password"}
                      placeholder={
                        login ? "Enter your password" : "12+ characters"
                      }
                      value={pass}
                      onChange={(e) => {
                        password(e.target.value);
                        error("");
                      }}
                    />
                    <button
                      type="button"
                      aria-label={show ? "Hide password" : "Show password"}
                      disabled={sending || !!fall}
                      onClick={() => reveal(!show)}
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      >
                        <path d="M2 12Q12 -4 22 12Q12 28 2 12Z" />
                        <circle cx="12" cy="12" r="3" />
                        {show && <path d="M3 3L21 21" />}
                      </svg>
                    </button>
                    {!!fall && (
                      <div className={s.ramp}>
                        {Array.from({ length: fall }, (_, i) => (
                          <i
                            key={i}
                            style={{
                              left: 12 + i * 8,
                              animationDelay: (fall - i) * 16 + "ms",
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  <div className={s.hint}>
                    <span id="pass-feedback" aria-live="polite">
                      {err ||
                        (!login && pass && warning.startsWith("Common")
                          ? warning
                          : "")}
                    </span>
                    {login ? (
                      <button
                        type="button"
                        disabled={sending || !!fall}
                        onClick={() => {
                          choose("Email");
                          go("recover");
                        }}
                      >
                        Forgot password?
                      </button>
                    ) : (
                      !err &&
                      !(pass && warning.startsWith("Common")) && (
                        <>
                          <meter
                            min={0}
                            max={12}
                            value={Math.min(12, pass.trim().length)}
                          />
                          {!warning ? "Length met" : "12+ characters"}
                        </>
                      )
                    )}
                  </div>
                </>
              )}
              {forgot && err && (
                <div role="alert" className={s.error}>
                  {err}
                </div>
              )}
              {join && (
                <div className={s.choice}>
                  Verify via{" "}
                  {(["Email", "SMS"] as const).map((c) => (
                    <button
                      type="button"
                      key={c}
                      disabled={sending || (join && c === "SMS")}
                      aria-pressed={channel === c}
                      onClick={() => choose(c)}
                    >
                      {join && c === "SMS" ? "SMS (soon)" : c}
                    </button>
                  ))}
                </div>
              )}
              <button
                className={s.primary}
                disabled={sending || busy || !!fall}
              >
                {sending
                  ? "Checking…"
                  : login
                    ? "Sign in"
                    : join
                      ? "Create account"
                      : forgot
                        ? "Continue"
                        : "Reset password"}
              </button>
              {(join || login) && (
                <>
                  <div className={s.or}>or</div>
                  <button
                    type="submit"
                    form="burneeys-google"
                    className={s.google}
                    disabled={
                      sending ||
                      busy ||
                      !!fall ||
                      process.env.NODE_ENV !== "development"
                    }
                  >
                    <b>G</b>Continue with Google
                  </button>
                </>
              )}
              <footer>
                {login
                  ? "New to Burneeys? "
                  : join
                    ? "Already have an account? "
                    : ""}
                <button
                  type="button"
                  disabled={sending || busy || !!fall}
                  onClick={login || join ? swap : () => go("login")}
                >
                  {login ? "Create account" : "Sign in"}
                </button>
              </footer>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
