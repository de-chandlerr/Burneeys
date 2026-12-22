import Image from "next/image";
import { useRouter } from "next/navigation";
import { signalNavigation } from "../loading/NavigationMotion";
import s from "./CategoryCards.module.css";

const artwork: Record<string, string> = {
  "Home & Decor": "time",
  "Desk Essentials": "desk",
  "Lights & Displays": "sound",
  "Fun & Gifts": "fun",
};

function Arrow() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 19 19 5M5 5h14v14" />
    </svg>
  );
}

export default function CategoryCards({
  onBrowse,
  categories,
}: {
  categories: string[];
  onBrowse: (name: string, from: HTMLButtonElement) => void;
}) {
  const router = useRouter();
  return (
    <section aria-labelledby="categories-title" className={s.section}>
      <div className={s.wrap}>
        <div className={s.heading}>
          <h2 id="categories-title">Shop by category</h2>
          <button
            type="button"
            aria-label="View all products"
            onClick={(e) => onBrowse("All products", e.currentTarget)}
          >
            View all <Arrow />
          </button>
        </div>
        <div className={s.grid}>
          {categories.map((name) => (
            <button
              type="button"
              className={s.card}
              key={name}
              onClick={() => {
                const url = "/shop?category=" + encodeURIComponent(name);
                signalNavigation(url);
                router.push(url);
              }}
            >
              <Image
                alt=""
                src={
                  "/images/categories/" + (artwork[name] ?? "desk") + ".webp"
                }
                width={786}
                height={691}
                unoptimized
              />
              <span>
                {name}
                <Arrow />
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
