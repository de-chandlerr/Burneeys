import type { Metadata } from 'next';
import { Outfit } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';
import NavigationMotion from '../components/loading/NavigationMotion';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Burneeys',
    template: '%s | Burneeys',
  },
  description:
    'Discover unique gadgets, innovative electronics and creative technology at Burneeys.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className={outfit.variable}>
      <body className={outfit.className}>
        <NavigationMotion />
        {children}
      </body>
    </html>
  );
}
