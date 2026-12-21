import s from "./AccountLoading.module.css";

export default function AccountLoading() {
  return (
    <main className={s.surface} aria-busy="true">
      <div role="status" aria-label="Loading account" className={s.track}>
        <span />
        <span />
        <span />
      </div>
    </main>
  );
}
