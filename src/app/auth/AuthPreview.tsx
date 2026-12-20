"use client";
import Link from "next/link";
import { useState, useRef, useEffect, type FormEvent } from "react";
import Gadget from "../../components/home/Gadget";
import s from "./Auth.module.css";

// Visual feedback for sample passwords only. No credentials leave this demo.
function passwordHint(raw: string) {
  const text = raw.trim().toLowerCase();
  const compact = text.replace(/[^a-z0-9]/g, "");
  const normalized = compact
    .replaceAll("0", "o")
    .replaceAll("4", "a")
    .replaceAll("1", "i")
    .replaceAll("3", "e")
    .replaceAll("5", "s");
  const sequence = [
    "01234567890123456789",
    "abcdefghijklmnopqrstuvwxyz",
    "qwertyuiopasdfghjklzxcvbnm",
  ].some(
    (row) =>
      compact.length >= 5 &&
      (row.includes(compact) ||
        row.split("").reverse().join("").includes(compact)),
  );
  if (
    sequence ||
    /^(?:password|passw0rd|admin|welcome|qwerty|letmein|burneeys|abc123|123456|iloveyou|monkey|dragon|login|test|secret)(?:password|qwerty)*[0-9]*$/.test(
      compact,
    ) ||
    /^(password|welcome|admin|letmein|burneeys)[a-z0-9]{0,5}$/.test(
      normalized,
    ) ||
    /^(.{1,16})\1+$/u.test(text) ||
    (text.length >= 6 && new Set(text).size <= 2) ||
    (compact.length >= 6 && /^(.{1,12})\1+$/.test(compact))
  )
    return "Common pattern. Try unrelated words.";
  if (text.length < 12) return "Use at least 12 characters.";
  return "";
}
type Mode = "login" | "join" | "recover" | "verify" | "reset" | "done";
const codes = { Email: "482917", SMS: "628315" };
function Verify({
  channel,
  next,
  back,
}: {
  channel: keyof typeof codes;
  next: () => void;
  back: () => void;
}) {
  const [digits, set] = useState<string[]>(Array(6).fill("")),
    [result, mark] = useState(""),
    [time, tick] = useState(30),
    [resent, resend] = useState(0);
  const code = String(Number(codes[channel]) + resent);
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
      if (result === "good") next();
      else {
        set(Array(6).fill(""));
        mark("");
        refs.current[0]?.focus();
      }
    }, 1450);
    return () => clearTimeout(timer);
  }, [result, next]);
  function enter(i: number, str: string) {
    if (result) return;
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
        if (!result && digits.every(Boolean))
          mark(digits.join("") === code ? "good" : "bad");
      }}
    >
      <h1>Check your {channel === "Email" ? "email" : "phone"}</h1>
      <p>
        {resent ? "New demo code" : "Demo " + channel + " code"} <b>{code}</b>.
        No message was sent.
      </p>
      <div className={s.boxes} data-result={result}>
        {digits.map((d, i) => (
          <label key={i} style={{ animationDelay: i * 85 + "ms" }}>
            <input
              aria-label={"Digit " + (i + 1)}
              inputMode="numeric"
              autoComplete={i ? "off" : "one-time-code"}
              value={d}
              readOnly={!!result}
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
                if (result) return;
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
        {result === "bad" ? "Wrong code. Try again." : ""}
      </div>
      <button
        className={s.primary}
        disabled={!digits.every(Boolean) || !!result}
        data-ok={result === "good"}
      >
        {result === "good" ? <b>✓ Verified</b> : "Verify"}
      </button>
      <footer>
        <button
          type="button"
          disabled={!!time || !!result}
          onClick={() => {
            resend(resent + 1);
            tick(30);
            set(Array(6).fill(""));
            refs.current[0]?.focus();
          }}
        >
          Resend code{time ? " in 0:" + String(time).padStart(2, "0") : ""}
        </button>{" "}
        ·{" "}
        <button type="button" onClick={back}>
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
    [channel, choose] = useState<keyof typeof codes>("Email"),
    [id, identify] = useState(""),
    [phone, number] = useState(""),
    [busy, lock] = useState(false);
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
    error("");
    reveal(false);
    password("");
    breakField(0);
    setMode(m);
  }
  function swap() {
    if (busy || fall) return;
    const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
    lock(true);
    setSignup(!signup);
    setRecover(false);
    identify("");
    number("");
    later(() => go(signup ? "login" : "join"), reduced ? 0 : 405);
    later(() => lock(false), reduced ? 0 : 920);
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || fall) return;
    if (
      !forgot &&
      (login
        ? pass !== "BurneeysDemo!26" ||
          id.trim().toLowerCase() !== "demo@example.com"
        : Boolean(warning))
    ) {
      error(login ? "Incorrect demo details. Try again." : warning);
      breakField(Math.max(1, Math.min(pass.length, 16)));
      reveal(false);
      later(() => {
        password("");
        breakField(0);
        input.current?.focus();
      }, 1300);
      return;
    }
    if (login || mode === "reset") {
      go("done");
      return;
    }
    setRecover(forgot);
    go("verify");
  }
  return (
    <main className={s.page} data-right={signup}>
      <nav>
        <Link href="/">← Back to shop</Link>
        <span>Preview · Use sample details only</span>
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
          {mode === "verify" ? (
            <Verify
              channel={channel}
              next={() => go(recover ? "reset" : "done")}
              back={() => go(recover ? "recover" : "join")}
            />
          ) : mode === "done" ? (
            <div>
              <h1>Demo complete</h1>
              <p>
                {recover
                  ? "Password reset"
                  : signup
                    ? "Registration"
                    : "Sign-in"}{" "}
                preview complete. No account or credentials were saved.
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
              {login && (
                <p>
                  Try the{" "}
                  <button
                    type="button"
                    onClick={() => {
                      identify("demo@example.com");
                      password("BurneeysDemo!26");
                      error("");
                    }}
                    disabled={!!fall}
                  >
                    demo login
                  </button>{" "}
                  or enter a wrong password.
                </p>
              )}
              {forgot && <p>Choose where to receive your demo code.</p>}
              {mode !== "reset" && (!forgot || channel === "Email") && (
                <label>
                  {login ? "Email or phone" : "Email address"}
                  <input
                    required
                    type={login ? "text" : "email"}
                    placeholder="demo@example.com"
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
                      readOnly={!!fall}
                      type={show ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder={
                        login ? "Enter sample password" : "12+ characters"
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
                      disabled={!!fall}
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
                        disabled={!!fall}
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
              {(join || forgot) && (
                <div className={s.choice}>
                  Verify via{" "}
                  {(["Email", "SMS"] as const).map((c) => (
                    <button
                      type="button"
                      key={c}
                      aria-pressed={channel === c}
                      onClick={() => choose(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
              <button className={s.primary} disabled={busy || !!fall}>
                {login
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
                  <button type="button" className={s.google} disabled>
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
                  disabled={busy || !!fall}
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
