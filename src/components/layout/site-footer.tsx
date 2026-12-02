import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white text-xs text-slate-500 print:hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="text-center sm:text-left">
          <span className="font-semibold text-emerald-950">Ved Medical Agency</span>
          <span className="mx-1.5 text-slate-300">&middot;</span>
          <span>Bhadohi, Uttar Pradesh – 221409</span>
          <span className="mx-1.5 text-slate-300">&middot;</span>
          <a href="tel:+919696485947" className="hover:text-teal-700 hover:underline">
            +91 9696485947
          </a>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <Link href="/legal/terms" className="hover:text-teal-700 hover:underline">
            Terms of Service
          </Link>
          <Link href="/legal/privacy-policy" className="hover:text-teal-700 hover:underline">
            Privacy Policy
          </Link>
          <Link href="/legal/disclaimer" className="hover:text-teal-700 hover:underline">
            Disclaimer
          </Link>
        </div>

        <div className="text-center sm:text-right">
          <a
            href="https://github.com/PixelSphereApps"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-emerald-900 hover:text-teal-700 hover:underline"
          >
            By Pixel Sphere - Aditya Yadav
          </a>
        </div>
      </div>
    </footer>
  );
}
