import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white text-xs text-slate-500 print:hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row items-center justify-between gap-3 md:gap-4">
        {/* Left: Brand */}
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-1.5 text-center">
          <span className="font-semibold text-emerald-950">Medicine Sphere</span>
          <span className="hidden sm:inline text-slate-300">&middot;</span>
          <span className="hidden sm:inline text-slate-500">
            Medical Distribution &amp; QR Catalogue
          </span>
        </div>

        {/* Center: Legal Links */}
        <nav
          aria-label="Legal"
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] sm:text-xs"
        >
          <Link
            href="/legal/terms"
            className="text-slate-600 hover:text-teal-700 hover:underline transition-colors"
          >
            Terms of Service
          </Link>
          <span className="text-slate-300">&middot;</span>
          <Link
            href="/legal/privacy-policy"
            className="text-slate-600 hover:text-teal-700 hover:underline transition-colors"
          >
            Privacy Policy
          </Link>
          <span className="text-slate-300">&middot;</span>
          <Link
            href="/legal/disclaimer"
            className="text-slate-600 hover:text-teal-700 hover:underline transition-colors"
          >
            Disclaimer
          </Link>
        </nav>

        {/* Right: Credit */}
        <div className="text-center md:text-right text-slate-600">
          <a
            href="https://pixelsphere.app"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-emerald-900 hover:text-teal-700 hover:underline transition-colors"
          >
            Pixel Sphere
          </a>{' '}
          Founded by{' '}
          <a
            href="https://iad1tya.cyou"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-emerald-900 hover:text-teal-700 hover:underline transition-colors"
          >
            Aditya Yadav
          </a>
        </div>
      </div>
    </footer>
  );
}
