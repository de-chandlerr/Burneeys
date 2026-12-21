import s from "./Skeleton.module.css";

export default function Skeleton({
  kind,
}: {
  kind: "shop" | "product" | "profile" | "wishlist";
}) {
  const profile = kind === "profile";
  const label = {
    shop: "products",
    product: "product details",
    wishlist: "wishlist",
    profile: "profile",
  }[kind];
  return (
    <div
      role="status"
      aria-label={"Loading " + label}
      className={profile ? s.profile : s.shell}
    >
      {!profile && (
        <div className={s.top}>
          <b />
          <b />
          <b />
        </div>
      )}
      <div className={s.content} aria-hidden="true">
        {profile ? (
          <>
            <div className={s.banner} />
            <div className={s.columns}>
              {[1, 2].map((i) => (
                <div className={s.card} key={i}>
                  <b />
                  <b />
                  <b />
                </div>
              ))}
            </div>
          </>
        ) : kind === "product" ? (
          <>
            <div className={s.crumb} />
            <div className={s.columns}>
              <div>
                <div className={s.hero} />
                <div className={s.thumbs}>
                  {[1, 2, 3, 4].map((i) => (
                    <b key={i} />
                  ))}
                </div>
              </div>
              <div className={s.description}>
                <b />
                <b />
                <b />
                <b />
                <b />
                <b />
              </div>
            </div>
          </>
        ) : (
          <>
            <div className={s.title} />
            {kind === "shop" && (
              <div className={s.filters}>
                {[1, 2, 3, 4].map((i) => (
                  <b key={i} />
                ))}
              </div>
            )}
            <div className={s.grid}>
              {[1, 2, 3].map((i) => (
                <div key={i} className={s.card}>
                  <div className={s.media} />
                  <b />
                  <b />
                  <b />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
