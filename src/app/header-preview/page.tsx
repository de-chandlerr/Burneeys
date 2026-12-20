import { notFound } from "next/navigation";
import StoreHeader from "../../components/layout/StoreHeader";

export const metadata = { title: "Header preview", robots: { index: false } };

export default function HeaderPreview() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <div
      style={{ minHeight: "100vh", background: "#2563FF", color: "#F8F7FF" }}
    >
      <StoreHeader />
      <main
        className="site-container"
        style={{ paddingBlock: "clamp(48px, 10vw, 150px)" }}
      >
        <p style={{ fontWeight: 700, letterSpacing: "0.12em", fontSize: 13 }}>
          01 / BLUE FRAME
        </p>
        <h1
          style={{
            fontSize: "clamp(36px, 6vw, 80px)",
            fontWeight: 800,
            lineHeight: 1.1,
            marginBlock: 16,
          }}
        >
          Header preview
        </h1>
        <p>Try searching for “speaker” or browsing Audio.</p>
        <p>
          Sample products and delivery message. Refresh to clear the cart and
          wishlist.
        </p>
      </main>
    </div>
  );
}
