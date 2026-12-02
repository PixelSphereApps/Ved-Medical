import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service | Ved Medical Agency',
};

export default function TermsPage() {
  return (
    <article className="space-y-5 text-sm text-slate-700 leading-relaxed">
      <div className="border-b border-slate-100 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">Terms of Service</h1>
        <p className="text-xs text-slate-500 mt-1">
          Ved Medical Agency &middot; Bhadohi, Uttar Pradesh – 221409
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">1. Platform Overview</h2>
        <p>
          This Medical Distribution &amp; QR Catalogue Management System was custom-built for{' '}
          <strong>Ved Medical Agency</strong> (Bhadohi, Uttar Pradesh – 221409) on the special
          request of <strong>Ved Prakash Maurya</strong>. The software is developed and technically
          maintained by <strong>Pixel Sphere</strong> (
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
          All pharmaceutical product listings, medicine names, SKUs, purchase costs, selling
          prices, MRP values, hospital-specific rates, stock quantities, and QR catalogue visibility
          are entered, verified, and managed exclusively by <strong>Ved Medical Agency</strong>.
        </p>
        <p>
          <strong>Pixel Sphere</strong> and <strong>Aditya Yadav</strong> act solely as the
          software developer and technical maintainer. Pixel Sphere does not control, verify, or
          guarantee the accuracy of medicine prices, stock availability, or regulatory compliance
          of any products listed on this platform.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          3. Authorised Use &amp; Hospital Catalogues
        </h2>
        <p>
          Admin and staff portals are restricted to authorised personnel of Ved Medical Agency.
          Public QR catalogue links are intended solely for the designated hospital or healthcare
          institution to view their approved rate list. Ved Medical Agency reserves the right to
          modify prices, hide products, or revoke any QR catalogue link at any time without prior
          notice.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">4. Limitation of Liability</h2>
        <p>
          To the maximum extent permitted by applicable law, neither Pixel Sphere nor Aditya Yadav
          shall be liable for any direct, indirect, incidental, or consequential damages arising
          from pricing errors, inventory discrepancies, business transactions, or temporary service
          interruptions. All commercial orders and price confirmations are handled directly between
          Ved Medical Agency and its partner hospitals.
        </p>
      </section>
    </article>
  );
}
