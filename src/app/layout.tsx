import type { Metadata, Viewport } from 'next';
import './globals.css';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export const viewport: Viewport = {
  themeColor: '#064E3B',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  icons: {
    icon: '/brand/logo.png?v=3',
    shortcut: '/brand/logo.png?v=3',
    apple: '/brand/logo.png?v=3',
  },
  title: {
    default: 'Medicine Sphere by Pixel Sphere | Medical Distribution & QR Catalogue',
    template: '%s | Medicine Sphere by Pixel Sphere',
  },
  description:
    'B2B pharmaceutical distribution, hospital-specific pricing (CP, SP, MRP), and QR catalogue management platform by Pixel Sphere.',
  keywords: [
    'Medicine Sphere',
    'Pixel Sphere',
    'Pharmaceutical Distribution',
    'Hospital Medicine Catalogue',
    'QR Medicine Rate List',
    'Medical Agency Software',
  ],
  authors: [{ name: 'Aditya Yadav (Pixel Sphere)', url: 'https://github.com/PixelSphereApps' }],
  creator: 'Pixel Sphere – Aditya Yadav',
  publisher: 'Pixel Sphere',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: appUrl,
    siteName: 'Medicine Sphere by Pixel Sphere',
    title: 'Medicine Sphere by Pixel Sphere | Medical Distribution & QR Catalogue',
    description:
      'Hospital-wise approved medicine rate lists, tiered pricing, and QR catalogue platform for pharmaceutical distributors.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Medicine Sphere by Pixel Sphere | Medical Distribution & QR Catalogue',
    description:
      'Hospital-wise approved medicine rate lists and QR catalogue platform for pharmaceutical distributors.',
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
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
