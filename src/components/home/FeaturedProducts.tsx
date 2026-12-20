import Gadget from "./Gadget";
import { products } from "./products";
import type { Shopping } from "./useShopping";
import s from "./FeaturedProducts.module.css";

import { prices } from "./prices";
function Icon({ name }: { name: "heart" | "bag" | "check" }) {
  return (
    <svg
      width="25"
      height="25"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d={
          name === "heart"
            ? "M12 21 3 12C-2 5 7-1 12 6c5-7 14-1 9 6Z"
            : name === "bag"
              ? "M4 7h16l1 15H3Z M8 9V6a4 4 0 0 1 8 0v3"
              : "m5 12 4 4L19 6"
        }
      />
    </svg>
  );
}

export default function FeaturedProducts({
  entries,
  shopping,
  onView,
}: {
  entries?: typeof products;
  shopping: Shopping;
  onView: (name: string, from: HTMLButtonElement) => void;
}) {
  const { saved, cart, toggleSaved, toggleCart } = shopping;
  return (
    <section
      className={s.shelf}
      aria-label={entries ? "Products" : undefined}
      aria-labelledby={entries ? undefined : "featured-title"}
    >
      <div className={s.wrap}>
        {!entries && (
          <div className={s.lead}>
            <h2 id="featured-title">Featured products</h2>
            <button
              type="button"
              onClick={(e) => onView("All products", e.currentTarget)}
            >
              View all <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
        <div className={s.grid}>
          {(entries ?? products).map(({ id, title }) => {
            const added = cart.includes(id);
            return (
              <article className={s.card} key={id} data-product={id}>
                <button
                  className={s.view}
                  type="button"
                  onClick={(e) => onView(title, e.currentTarget)}
                  aria-label={"View " + title}
                >
                  <span className={s.art}>
                    <Gadget id={id} paused />
                  </span>
                  <span className={s.name}>{title}</span>
                  <span className={s.price}>
                    Rs. {prices[id].toLocaleString("en-US")}
                  </span>
                </button>
                <button
                  className={s.heart}
                  type="button"
                  aria-label={"Save " + title}
                  aria-pressed={saved.includes(id)}
                  onClick={() => toggleSaved(id)}
                >
                  <Icon name="heart" />
                </button>
                <button
                  data-added={added}
                  className={s.bag}
                  type="button"
                  aria-label={
                    (added ? "Remove from cart: " : "Add to cart: ") + title
                  }
                  onClick={() => toggleCart(id)}
                >
                  <Icon name={added ? "check" : "bag"} />
                  {added ? "Remove from cart" : "Add to cart"}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
