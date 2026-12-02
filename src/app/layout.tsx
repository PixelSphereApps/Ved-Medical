import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export const viewport: Viewport = {
  themeColor: '#064E3B',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: 'Ved Medical Agency | Medical Distribution & QR Catalogue',
    template: '%s | Ved Medical Agency',
  },
  description:
    'Pharmaceutical distribution, hospital-specific pricing, inventory, and QR catalogue management for Ved Medical Agency, Bhadohi, Uttar Pradesh – 221409.',
  keywords: [
    'Ved Medical Agency',
    'Bhadohi',
    'Pharmaceutical Distribution',
    'Hospital Medicine Catalogue',
    'QR Medicine Rate List',
    'Pixel Sphere',
  ],
  authors: [{ name: 'Aditya Yadav (Pixel Sphere)', url: 'https://github.com/PixelSphereApps' }],
  creator: 'Pixel Sphere – Aditya Yadav',
  publisher: 'Ved Medical Agency',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: appUrl,
    siteName: 'Ved Medical Agency',
    title: 'Ved Medical Agency | Medical Distribution & QR Catalogue',
    description:
      'Hospital-wise approved medicine rate lists, stock availability, and distribution portal for Ved Medical Agency, Bhadohi (221409).',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ved Medical Agency | Medical Distribution & QR Catalogue',
    description:
      'Hospital-wise approved medicine rate lists and distribution portal for Ved Medical Agency, Bhadohi (221409).',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
