import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Disclaimer | Ved Medical Agency',
};

export default function DisclaimerPage() {
  return (
    <article className="space-y-5 text-sm text-slate-700 leading-relaxed">
      <div className="border-b border-slate-100 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          Pricing, Medical &amp; Platform Disclaimer
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Ved Medical Agency &middot; Bhadohi, Uttar Pradesh – 221409
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          1. Pricing &amp; Availability Subject to Confirmation
        </h2>
        <p>
          All medicine rates, MRP figures, pack sizes, and stock availability statuses displayed
          in this system and on hospital QR catalogues are managed by{' '}
          <strong>Ved Medical Agency</strong> and are subject to final confirmation at the time of
          order or invoicing.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          2. No Medical Advice or Online Ordering
        </h2>
        <p>
          This application is a B2B pharmaceutical distribution and rate-catalogue tool. It does
          not provide medical advice, prescriptions, or clinical recommendations, nor does it
          process online payments or direct e-commerce orders.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          3. Software Maintainer Disclaimer (Pixel Sphere)
        </h2>
        <p>
          This platform was built by <strong>Pixel Sphere</strong> (
          <a
            href="https://github.com/PixelSphereApps"
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal-700 hover:underline"
          >
            github.com/PixelSphereApps
          </a>
          , founded by <strong>Aditya Yadav</strong>) specially for{' '}
          <strong>Ved Medical Agency</strong> upon request from{' '}
          <strong>Ved Prakash Maurya</strong>. Pixel Sphere only maintains the software
          application and holds no responsibility or liability for medicine pricing, product
          authenticity, expiry/batch compliance, or commercial disputes.
        </p>
      </section>
    </article>
  );
}
