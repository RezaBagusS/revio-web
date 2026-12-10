import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: 'Revio.my.id — Riset Ulasan Kompetitor & Generator Skrip Jualan AI',
  description:
    'Ubah ratusan ulasan pembeli Shopee menjadi Pain Points, Deskripsi SEO Anti-Ragu, 5 Skrip Video TikTok/Reels, dan FAQ CS dalam hitungan detik.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="scroll-smooth">
      <body className={`${plusJakartaSans.className} bg-white text-slate-900 antialiased`}>
        {children}
      </body>
    </html>
  );
}
