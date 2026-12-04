import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Disclaimer',
};

export default function DisclaimerPage() {
  return (
    <article className="space-y-6 text-sm text-slate-700 leading-relaxed">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          Pricing, Medical &amp; Platform Disclaimer
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Medicine Sphere by Pixel Sphere &middot; Effective Date: December 2026
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          1. Rates Subject to Final Confirmation
        </h2>
        <p>
          All medicine prices (Selling Price and MRP), pack sizes, formulations, and catalogue
          entries displayed in <strong>Medicine Sphere</strong> and on hospital QR catalogues are
          entered and maintained exclusively by the distributing{' '}
          <strong>Medical Agency</strong>. Displayed rates are for informational reference and are
          subject to final confirmation by the distributor at the time of order placement or
          invoicing.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          2. No Medical Advice, Prescriptions, or Online Ordering
        </h2>
        <p>
          Medicine Sphere is strictly a B2B pharmaceutical distribution and rate-catalogue
          platform. Nothing on this platform constitutes medical advice, clinical guidance, or a
          prescription. The platform does not process online payments, e-commerce checkouts, or
          automated medicine orders.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          3. Pharmaceutical &amp; Regulatory Compliance
        </h2>
        <p>
          The subscribing Medical Agency is solely responsible for verifying product authenticity,
          batch numbers, expiry dates, storage conditions, and compliance with applicable drug
          licensing and GST laws.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          4. Software Provider Non-Liability (Pixel Sphere)
        </h2>
        <p>
          <strong>Medicine Sphere</strong> is developed and maintained by{' '}
          <strong>Pixel Sphere</strong> (
          <a
            href="https://github.com/PixelSphereApps"
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal-700 hover:underline"
          >
            github.com/PixelSphereApps
          </a>
          , founded by <strong>Aditya Yadav</strong>). Pixel Sphere provides technical software
          infrastructure only and assumes zero responsibility or liability for pricing accuracy,
          product quality, supply fulfillment, or commercial disputes between medical distributors
          and hospitals.
        </p>
      </section>
    </article>
  );
}
