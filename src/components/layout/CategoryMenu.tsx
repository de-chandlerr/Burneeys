import Image from "next/image";
import { categories, products } from "../home/products";
import s from "./StoreHeader.module.css";

export default function CategoryMenu({
  select,
}: {
  select: (name: string) => void;
}) {
  return (
    <div className={s.mega} id="store-categories">
      <div className={s.columns}>
        {[
          ["Categories", ...categories],
          [
            "Explore",
            "All products",
            "New Arrivals",
            "Best Sellers",
            "Trending",
            "Deals",
          ],
          ["Featured gadgets", ...products.map((p) => p.title)],
        ].map(([label, ...names]) => (
          <div key={label}>
            <h3>{label}</h3>
            {names.map((name) => (
              <button key={name} onClick={() => select(name)}>
                {name}
              </button>
            ))}
          </div>
        ))}
        {["glow", "sound"].map((id, i) => (
          <button
            key={id}
            className={s.tile}
            onClick={() => select(products[i + 1].title)}
          >
            <Image
              unoptimized
              src={"/images/categories/" + id + ".webp"}
              alt=""
              width={240}
              height={220}
            />
            {products[i + 1].title}
          </button>
        ))}
      </div>
    </div>
  );
}
