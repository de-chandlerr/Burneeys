'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

const palette = [
  ['Electric Blue', '#2563FF', 'bg-electric-blue'],
  ['Electric Cyan', '#00D9FF', 'bg-electric-cyan'],
  ['Cyber Purple', '#7C3AED', 'bg-cyber-purple'],
  ['Frost White', '#F8F7FF', 'bg-frost-white'],
  ['Deep Midnight', '#0B0814', 'bg-deep-midnight'],
  ['Dark Onyx', '#191527', 'bg-dark-onyx'],
];

const products = [
  ['speaker', 'Pocket Speaker', 'Bluetooth · Graphite', '8,990'],
  ['headphones', 'Studio Headphones', 'Wireless · Silver', '14,990'],
  ['watch', 'Active Watch', 'GPS · Midnight', '12,490'],
  ['camera', 'Mini Camera', '4K · Graphite', '18,990'],
];

export default function Preview() {
  const [cart, setCart] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  function toggle(items: string[], id: string) {
    return items.includes(id) ? items.filter(item => item !== id) : [...items, id];
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="bg-navigation">
        <div className="site-container flex h-16 items-center justify-between gap-3 md:h-[72px] lg:h-20">
          <Link href="/" aria-label="Burneeys home">
            <Image src="/logos/burneeys-transparent.svg" alt="Burneeys" width={1552} height={241} className="w-32 sm:w-48" />
          </Link>
          <p aria-live="polite" className="text-sm font-medium sm:text-base">
            Saved {saved.length} <span className="mx-1 text-cyan">/</span> Cart {cart.length}
          </p>
        </div>
      </header>
      <main className="site-container py-8 md:py-12">
        <p className="mb-2 text-sm font-bold tracking-widest uppercase">Blue Frame · Outfit · Soft</p>
        <h1 className="text-4xl font-extrabold md:text-hero">Design system</h1>
        <p className="mt-3">Sample products and prices. Changes reset when you refresh.</p>
        <div className="mt-8 mb-4 flex items-center justify-between">
          <h2 className="text-2xl md:text-section">New arrivals</h2>
          <button type="button" disabled={!cart.length && !saved.length}
            className="min-h-11 rounded-button px-2 font-semibold underline underline-offset-4 disabled:opacity-70"
            onClick={() => { setCart([]); setSaved([]); }}>Reset</button>
        </div>
        <div className="product-grid">
          {products.map(([id, name, details, price], index) => {
            const liked = saved.includes(id);
            const added = cart.includes(id);
            return (
              <article key={id} className="flex min-w-0 flex-col rounded-card border-2 border-accent bg-surface p-3 text-surface-foreground shadow-card hover:shadow-card-hover motion-safe:transition-shadow sm:p-5">
                <div className="flex items-center justify-between">
                  {index === 0 && <span className="rounded-badge bg-cyan px-3 py-1 text-badge font-bold text-deep-midnight">NEW</span>}
                  <button type="button" aria-label={'Save ' + name} aria-pressed={liked}
                    className="ml-auto grid size-11 place-items-center rounded-full text-accent"
                    onClick={() => setSaved(prev => toggle(prev, id))}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M12 21 3 12C-2 6 6-1 12 6c6-7 14 0 9 6Z" />
                    </svg>
                  </button>
                </div>
                <Image unoptimized src={'/design-system/' + id + '.svg'} alt="" width={288} height={250} className="mb-3 h-28 w-full object-contain sm:h-44" />
                <h3 className="text-base font-semibold sm:text-product">{name}</h3>
                <p className="mt-1 mb-4 text-sm sm:text-body">{details}</p>
                <p className="mt-auto text-base font-bold sm:text-price">Rs. {price}</p>
                <button type="button" aria-label={(added ? 'Remove ' : 'Add ') + name + (added ? ' from cart' : ' to cart')}
                  onClick={() => setCart(prev => toggle(prev, id))}
                  className={'mt-3 min-h-11 w-full rounded-button px-1 text-sm font-semibold shadow-button sm:text-body ' + (added ? 'bg-cyan text-deep-midnight' : 'bg-button text-button-foreground hover:bg-accent')}>
                  {added ? 'Remove' : 'Add to cart'}
                </button>
              </article>
            );
          })}
        </div>
        <section className="mt-10 rounded-card bg-surface p-5 text-surface-foreground shadow-card md:p-8">
          <h2 className="text-2xl md:text-section">Brand colours</h2>
          <ul className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
            {palette.map(([name, hex, colour]) => (
              <li key={hex}>
                <div className={'mb-2 h-16 rounded-button border border-dark-onyx/20 ' + colour} />
                <p className="font-semibold">{name}</p>
                <p className="text-label">{hex}</p>
              </li>
            ))}
          </ul>
          <h2 className="mt-8 text-2xl md:text-section">Outfit</h2>
          <p className="mt-3 text-xl font-extrabold">Extra Bold 800 · Hero</p>
          <p className="text-xl font-bold">Bold 700 · Headings and prices</p>
          <p className="font-semibold">Semi Bold 600 · Products and buttons</p>
          <p className="font-medium">Medium 500 · Navigation</p>
          <p>Regular 400 · Descriptions</p>
        </section>
      </main>
    </div>
  );
}
