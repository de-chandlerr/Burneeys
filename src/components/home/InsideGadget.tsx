"use client";
import { useId, useState } from "react";
import Link from "next/link";
import s from "./InsideGadget.module.css";

function Clock() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const paint = (name: string) => "url(#" + id + name + ")";
  return (
    <svg className={s.diagram} viewBox="0 0 740 410" aria-hidden="true">
      <defs>
        <linearGradient id={id + "rim"} x2=".22" y2="1">
          {[
            "#fbffff",
            "#677792",
            "#101427",
            "#050717",
            "#434d67",
            "#090b15",
            "#030510",
            "#444a62",
            "#050914",
          ].map((c, i) => (
            <stop key={i} offset={i / 8} stopColor={c} />
          ))}
        </linearGradient>
        <linearGradient id={id + "edge"} x2=".6" y2="1">
          {[
            "#e3f7ff",
            "#738dbf",
            "#242b43",
            "#faffff",
            "#28324d",
            "#9daacd",
            "#151933",
          ].map((c, i) => (
            <stop key={i} offset={i / 6} stopColor={c} />
          ))}
        </linearGradient>
        <linearGradient id={id + "base"}>
          {[
            "#070919",
            "#5b6482",
            "#141624",
            "#090913",
            "#030511",
            "#131624",
            "#090d17",
          ].map((c, i) => (
            <stop key={i} offset={i / 6} stopColor={c} />
          ))}
        </linearGradient>
        <radialGradient id={id + "glow"}>
          <stop stopColor="#5ecaff" stopOpacity=".8" />
          <stop offset="1" stopColor="#2563ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="370" cy="368" rx="352" ry="34" fill={paint("glow")} />
      <g
        className={s.guides}
        fill="none"
        stroke="#55deff"
        strokeWidth="1.2"
        opacity=".84"
      >
        <path
          strokeDasharray="5 5"
          d="M55 179H688M144 25V8M599 25V8M610 30H690M610 328H690M270 344V394M470 344V394"
        />
        <path d="M146 14H598m-8 -4 8 4-8 4M154 10l-8 4 8 4M681 30V328m-4 -8 4 8 4-8M677 38l4-8 4 8M270 388H470m-7 -4 7 4-7 4M277 384l-7 4 7 4" />
      </g>
      <path
        d="M257 330Q370 320 483 330V359Q483 370 468 370H272Q257 370 257 359Z"
        fill={paint("base")}
        stroke="#090916"
        strokeWidth="2"
      />
      <ellipse
        cx="370"
        cy="330"
        rx="113"
        ry="6"
        fill="#1d2234"
        stroke={paint("edge")}
        strokeWidth="2"
      />
      <g transform="translate(370 179)">
        <g className={s.back}>
          {Array.from({ length: 24 }, (_, i) => (
            <circle
              key={i}
              cx={i - 24}
              cy="0"
              r="140"
              fill="none"
              stroke={i === 23 ? paint("edge") : paint("rim")}
              strokeWidth={i === 23 ? 19 : 21}
            />
          ))}
          <circle r="140" fill="none" stroke="#141b2b" strokeWidth="15" />
          <circle r="131" fill="none" stroke="#7985a3" />
        </g>
        <g className={s.middle} fill="none">
          <circle r="128" stroke="#04152a" strokeWidth="12" cx="-3" />
          <circle r="128" stroke={paint("edge")} strokeWidth="10" />
          <circle r="128" stroke="#2a3958" strokeWidth="6" />
          <circle
            r="122"
            stroke="#7fdcff"
            strokeDasharray="2 4.388"
            strokeWidth="3"
          />
          <g transform="rotate(-52)">
            <rect
              x="-12"
              y="-135"
              width="24"
              height="15"
              rx="4"
              fill="#00d9ff"
              stroke="#eeffff"
              strokeWidth="2"
            />
            <circle cy="-127" r="15" stroke="#00d9ff" opacity=".7" />
          </g>
        </g>
        <g className={s.front}>
          <circle r="142" fill="none" stroke={paint("edge")} strokeWidth="14" />
          <circle r="142" fill="none" stroke="#111628" strokeWidth="11" />
          {Array.from({ length: 60 }, (_, i) => (
            <path
              key={i}
              transform={"rotate(" + i * 6 + ")"}
              d={i % 5 ? "M0 -145v5" : "M0 -148v16"}
              stroke={i % 5 ? "#9ba6c3" : "white"}
              strokeWidth={i % 5 ? 1 : 3.6}
              strokeLinecap="round"
            />
          ))}
          <path
            d="M-100 -78 0 0 103 -89"
            stroke="#090d25"
            strokeWidth="15"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M-100 -78 0 0 103 -89"
            stroke="white"
            strokeWidth="10"
            fill="none"
            strokeLinecap="round"
          />
          <circle r="15" fill={paint("edge")} stroke="#fff" />
          <circle r="8" fill="#cbd3ec" />
        </g>
      </g>
    </svg>
  );
}
const services = [
  [
    "Islandwide delivery",
    "Across Sri Lanka",
    "M2 17V6h12v11H8M2 17h2M14 9h4l4 5v3h-2M14 17h2M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  ],
  [
    "Cash on delivery",
    "Pay when it arrives",
    "M12 2 2 7v10l10 5 10-5V7L12 2M2 7l10 5 10-5M12 12v10M7 4.5l10 5V13",
  ],
  [
    "Save for later",
    "View your wishlist ↗",
    "M12 21 3.8 13a5.7 5.7 0 0 1 8.2-8 5.7 5.7 0 0 1 8.2 8Z",
  ],
  [
    "Need help?",
    "Contact us ↗",
    "M21 11a9 8 0 0 1-9 8q-2 0-4-.8L3 21l1.3-5.4A9 8 0 1 1 21 11ZM8 11h.1M12 11h.1M16 11h.1",
  ],
];
export default function InsideGadget({
  onContact,
  showClock = true,
}: {
  showClock?: boolean;
  onContact: (from: HTMLButtonElement) => void;
}) {
  const [joined, setJoined] = useState(false);
  const info = useId();
  return (
    <div className={s.area}>
      <div className={s.wrap}>
        {showClock && (
          <section aria-label="Inside the gadget">
            <button
              className={s.banner}
              type="button"
              aria-expanded={joined}
              aria-controls={info}
              onClick={() => setJoined((v) => !v)}
            >
              <span className={s.copy}>
                <span className={s.title}>
                  How do the
                  <br />
                  hands float?
                </span>
                <span className={s.link}>
                  {joined
                    ? "Show the layers again ↑"
                    : "Inside the Hollow Clock ↗"}
                </span>
              </span>
              <Clock />
            </button>
            <div className={s.explain} hidden={!joined} id={info}>
              <p>
                <strong>Follow the minute hand.</strong> Its tip connects to a
                rotating ring at the edge. The ring carries the hand around the
                dial and supports the centre pivot.
              </p>
              <p>
                <strong>Look behind the rim.</strong> Magnets on a slower ring
                guide the hour hand. With the drive hidden around the edge, the
                middle stays open.
              </p>
            </div>
          </section>
        )}
        <section className={s.services} aria-label="Shopping essentials">
          {services.map(([title, line, d], i) => {
            const content = (
              <>
                <svg
                  width="34"
                  height="34"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d={d} />
                </svg>
                <span>
                  <strong>{title}</strong>
                  {line}
                </span>
              </>
            );
            if (i === 2)
              return (
                <Link key={title} href="/wishlist">
                  {content}
                </Link>
              );
            return i === 3 ? (
              <button
                type="button"
                key={title}
                onClick={(e) => onContact(e.currentTarget)}
              >
                {content}
              </button>
            ) : (
              <div key={title}>{content}</div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
