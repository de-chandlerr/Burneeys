import s from "./WhatsApp.module.css";

const digits = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(
  /[\s()+-]/g,
  "",
);
const number = /^0\d{9}$/.test(digits) ? "94" + digits.slice(1) : digits;
export const chatURL = /^[1-9]\d{7,14}$/.test(number)
  ? "https://wa.me/" + number
  : "";

export function WhatsAppButton() {
  if (!chatURL) return null;
  return (
    <a
      className={s.chat}
      aria-label="Chat with Burneeys on WhatsApp"
      href={chatURL}
      target="_blank"
      rel="noopener noreferrer"
    >
      <svg
        aria-hidden="true"
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
      >
        <path
          d="M5.8 22.4a12 12 0 1 1 4.5 4.2L4 28.3Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          fill="currentColor"
          d="M11.3 9.4c-.6 0-2.1 1.6-2.1 3.5 0 3.4 5.6 9.8 10.9 9.8 1.7 0 3.4-1.5 3.4-3.4 0-.4-3.6-2.2-4-2.1-.5.1-1.5 2-2 1.9-1.8-.6-4.4-3-4.7-4.3-.1-.5 1.6-1.6 1.5-2.2L13 9.7c-.2-.4-1.2-.3-1.7-.3Z"
        />
      </svg>
      <span aria-hidden="true" className={s.tip}>
        Chat with us on WhatsApp
      </span>
    </a>
  );
}
