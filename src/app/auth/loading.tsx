import s from "./AccountLoading.module.css";

export default function AccountLoading() {
  return (
    <div className={s.screen} role="status" aria-label="Loading account">
      <div aria-hidden="true">
        <div className={s.bar}>
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className={s.layout}>
          <div className={s.sidebar}>
            <div className={s.person}>
              <i />
              <i />
            </div>
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div key={item} className={s.link}>
                <i />
                <i />
              </div>
            ))}
          </div>
          <div className={s.content}>
            <div className={s.heading}>
              <div>
                <i />
                <i />
              </div>
              <div>
                <i />
                <i />
              </div>
            </div>
            <div className={s.cards}>
              <div className={s.feature}>
                <i />
                <i />
                <i />
                <div className={s.steps}>
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <i />
              </div>
              <div className={s.small}>
                <i />
                <i />
              </div>
              <div className={s.small}>
                <i />
                <i />
              </div>
              <div className={s.wide}>
                <i />
                <i />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
