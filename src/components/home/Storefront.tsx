"use client";

import Image from "next/image";
import { useRef } from "react";
import StoreHeader from "../layout/StoreHeader";
import styles from "./ElectricStudio.module.css";

export default function Storefront() {
  const header = useRef<{ showAudio: (from: HTMLButtonElement) => void }>(null);
  return (
    <>
      <StoreHeader ref={header} />
      <main className="min-h-screen bg-background">
        <section className={styles.hero} aria-labelledby="studio-title">
          <div className={styles.content}>
            <div className={styles.copy}>
              <p>Studio headphones</p>
              <h1 id="studio-title">
                Turn it up.
                <br />
                Tune out.
              </h1>
              <button
                type="button"
                onClick={(event) =>
                  header.current?.showAudio(event.currentTarget)
                }
              >
                Shop audio
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 19 19 5M5 5h14v14" />
                </svg>
              </button>
            </div>
            <div className={styles.stage}>
              <div className={styles.waves} aria-hidden="true" />
              <Image
                src="/images/hero/studio-headphones.webp"
                alt="Silver over-ear headphones with charcoal cushions"
                width={1280}
                height={1280}
                sizes="(max-width: 700px) 72vw, (max-width: 1600px) 36vw, 576px"
                preload
              />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
