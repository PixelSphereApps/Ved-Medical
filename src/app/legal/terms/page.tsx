import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service',
};

export default function TermsPage() {
  return (
    <article className="space-y-5 text-sm text-slate-700 leading-relaxed">
      <div className="border-b border-slate-100 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">Terms of Service</h1>
        <p className="text-xs text-slate-500 mt-1">
          Medicine Sphere by Pixel Sphere &middot; Pharmaceutical Distribution Platform
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">1. Platform Overview</h2>
        <p>
          <strong>Medicine Sphere</strong> is a B2B pharmaceutical distribution, tiered pricing,
          and QR catalogue management platform developed and maintained by{' '}
          <strong>Pixel Sphere</strong> (
          <a
            href="https://github.com/PixelSphereApps"
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal-700 hover:underline"
          >
            github.com/PixelSphereApps
          </a>
          ), founded by <strong>Aditya Yadav</strong>.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          2. Data Ownership &amp; Content Responsibility
        </h2>
        <p>
          All pharmaceutical product listings, medicine names, SKUs, purchase costs (CP), selling
          prices (SP), MRP values, hospital-specific rates, stock quantities, and QR catalogue
          visibility are entered, verified, and managed exclusively by the subscribing{' '}
          <strong>Medical Agency / Distributor</strong> using this platform.
        </p>
        <p>
          <strong>Pixel Sphere</strong> and <strong>Aditya Yadav</strong> act solely as the
          software provider and technical maintainer. Pixel Sphere does not control, verify, or
          guarantee the accuracy of medicine prices, stock availability, or regulatory compliance
          of any products listed by a distributor.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          3. Authorised Use &amp; Hospital Catalogues
        </h2>
        <p>
          Admin and staff portals are restricted to authorised personnel of the subscribing
          medical agency. Public QR catalogue links are intended solely for the designated
          hospital or healthcare institution to view their approved rate list. The distributor
          reserves the right to modify prices, hide products, or revoke any QR catalogue link at
          any time without prior notice.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">4. Limitation of Liability</h2>
        <p>
          To the maximum extent permitted by applicable law, neither Pixel Sphere nor Aditya Yadav
          shall be liable for any direct, indirect, incidental, or consequential damages arising
          from pricing errors, inventory discrepancies, business transactions, or temporary service
          interruptions. All commercial orders and price confirmations are handled directly between
          the medical distributor and its partner hospitals.
        </p>
      </section>
    </article>
  );
}
