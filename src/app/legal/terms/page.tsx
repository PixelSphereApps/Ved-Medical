import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service',
};

export default function TermsPage() {
  return (
    <article className="space-y-6 text-sm text-slate-700 leading-relaxed">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">Terms of Service</h1>
        <p className="text-xs text-slate-500 mt-1">
          Medicine Sphere by Pixel Sphere &middot; Effective Date: December 2026
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          1. Agreement &amp; Platform Identity
        </h2>
        <p>
          These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and use of{' '}
          <strong>Medicine Sphere</strong>, a B2B pharmaceutical distribution, tiered hospital
          pricing, and QR catalogue management software platform developed and maintained by{' '}
          <strong>Pixel Sphere</strong> (
          <a
            href="https://github.com/PixelSphereApps"
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal-700 hover:underline"
          >
            github.com/PixelSphereApps
          </a>
          ), founded by <strong>Aditya Yadav</strong> (&ldquo;Pixel Sphere&rdquo;, &ldquo;we&rdquo;,
          or &ldquo;us&rdquo;). By accessing the admin portal or any public hospital QR catalogue,
          you agree to be bound by these Terms.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          2. Software-Only Role (No Pharmaceutical Distribution)
        </h2>
        <p>
          <strong>Medicine Sphere</strong> is strictly a software-as-a-service (SaaS) management
          and rate-catalogue tool. Pixel Sphere is a technology provider only—it is{' '}
          <strong>not</strong> a licensed pharmaceutical distributor, wholesaler, pharmacy, or
          healthcare provider, and does not buy, store, sell, ship, or invoice any medicines.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          3. Data Ownership &amp; Regulatory Responsibility
        </h2>
        <p>
          All product records, medicine names, SKUs, Cost Prices (CP), Selling Prices (SP), MRP
          values, HSN/GST rates, hospital lists, and QR catalogue visibility are entered, verified,
          and controlled solely by the subscribing <strong>Medical Agency / Distributor</strong>.
        </p>
        <p>
          The subscribing Medical Agency is solely responsible for ensuring that all pricing,
          product descriptions, drug licenses, batch/expiry compliance, and tax/regulatory
          obligations comply with applicable laws (including the Drugs and Cosmetics Act and GST
          regulations).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          4. Account Security &amp; Access Control
        </h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Staff Accounts:</strong> The Agency Owner/Admin is responsible for managing
            employee credentials, assigning least-privilege permissions, and disabling accounts of
            departed staff.
          </li>
          <li>
            <strong>QR Catalogue Links:</strong> Public QR links use unguessable tokens intended
            solely for the designated hospital. Agencies may revoke or regenerate tokens at any
            time via the QR Catalogues module.
          </li>
          <li>
            <strong>Prohibited Conduct:</strong> Users and visitors must not attempt to enumerate
            QR tokens, scrape data, bypass Row Level Security (RLS), or access Cost Price (CP) or
            internal agency records without authorization.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          5. Disclaimer of Warranties &amp; Limitation of Liability
        </h2>
        <p>
          Medicine Sphere is provided on an <strong>&ldquo;AS IS&rdquo;</strong> and{' '}
          <strong>&ldquo;AS AVAILABLE&rdquo;</strong> basis without warranties of any kind. To the
          maximum extent permitted by law, <strong>Pixel Sphere</strong> and{' '}
          <strong>Aditya Yadav</strong> shall not be liable for any direct, indirect, incidental,
          special, or consequential damages—including lost profits, pricing errors, stock
          discrepancies, service downtime, or commercial disputes—arising from the use of this
          platform.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          6. Indemnification &amp; Governing Law
        </h2>
        <p>
          The subscribing Medical Agency agrees to indemnify and hold harmless Pixel Sphere and
          Aditya Yadav from any claims, regulatory penalties, or damages arising out of data
          entered by the agency or transactions between the agency and its buyers. These Terms are
          governed by the laws of India.
        </p>
      </section>
    </article>
  );
}
