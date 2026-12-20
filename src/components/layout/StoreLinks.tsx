// Supply verified public links before launch. Empty entries are visual placeholders.
export const contactURL: string = "";
const socials = [
  [
    "Facebook",
    "",
    "M14 22V13H17L17.5 9H14V7Q14 5 16 5H18V2H14Q10 2 10 7V9H7V13H10V22Z",
  ],
  [
    "Instagram",
    "",
    "M8 3H16Q21 3 21 8V16Q21 21 16 21H8Q3 21 3 16V8Q3 3 8 3ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 7h.4",
  ],
  [
    "YouTube",
    "",
    "M2 12Q2 5 5 5H19Q22 5 22 12T19 19H5Q2 19 2 12ZM10 8V16L16 12Z",
  ],
  [
    "WhatsApp",
    "",
    "M3 21l1.5-5A9 9 0 1 1 8 20ZM8 8q1 7 8 8M8 8l1 2M16 16l-2-1",
  ],
  [
    "TikTok",
    "",
    "M13 2H16Q17 6 21 6V10L16 9V16A6.5 6.5 0 1 1 10 9V13A2.8 2.8 0 1 0 13 16Z",
  ],
];
export default function StoreLinks() {
  return (
    <>
      {socials.map(([name, url, d]) => {
        const outline = ["Instagram", "WhatsApp"].includes(name);
        const icon = (
          <svg
            aria-hidden="true"
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill={outline ? "none" : "currentColor"}
            fillRule="evenodd"
            stroke={outline ? "currentColor" : "none"}
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d={d} />
          </svg>
        );
        return url ? (
          <a key={name} href={url} aria-label={name}>
            {icon}
          </a>
        ) : (
          <span key={name} role="img" aria-label={name}>
            {icon}
          </span>
        );
      })}
    </>
  );
}
