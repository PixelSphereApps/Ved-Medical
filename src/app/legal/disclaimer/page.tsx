import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Disclaimer',
};

export default function DisclaimerPage() {
  return (
    <article className="space-y-5 text-sm text-slate-700 leading-relaxed">
      <div className="border-b border-slate-100 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          Pricing, Medical &amp; Platform Disclaimer
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Medicine Sphere by Pixel Sphere &middot; Pharmaceutical Distribution Platform
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          1. Pricing &amp; Availability Subject to Confirmation
        </h2>
        <p>
          All medicine rates, MRP figures, pack sizes, and catalogue details displayed in this
          system and on hospital QR catalogues are managed solely by the distributing{' '}
          <strong>Medical Agency</strong> and are subject to final confirmation at the time of
          order or invoicing.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          2. No Medical Advice or Online Ordering
        </h2>
        <p>
          <strong>Medicine Sphere</strong> is a B2B pharmaceutical distribution and rate-catalogue
          tool. It does not provide medical advice, prescriptions, or clinical recommendations, nor
          does it process online payments or direct e-commerce orders.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          3. Software Provider Disclaimer (Pixel Sphere)
        </h2>
        <p>
          This platform is developed and maintained by <strong>Pixel Sphere</strong> (
          <a
            href="https://github.com/PixelSphereApps"
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal-700 hover:underline"
          >
            github.com/PixelSphereApps
          </a>
          , founded by <strong>Aditya Yadav</strong>). Pixel Sphere only provides and maintains
          the software platform and holds no responsibility or liability for medicine pricing,
          product authenticity, expiry/batch compliance, or commercial disputes.
        </p>
      </section>
    </article>
  );
}
