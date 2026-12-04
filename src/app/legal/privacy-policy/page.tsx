import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
};

export default function PrivacyPolicyPage() {
  return (
    <article className="space-y-6 text-sm text-slate-700 leading-relaxed">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">Privacy Policy</h1>
        <p className="text-xs text-slate-500 mt-1">
          Medicine Sphere by Pixel Sphere &middot; Effective Date: December 2026
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          1. Data Controller vs. Technical Maintainer
        </h2>
        <p>
          Each subscribing <strong>Medical Agency / Distributor</strong> acts as the{' '}
          <strong>Data Controller</strong> for all business, product, pricing, and hospital
          records stored in <strong>Medicine Sphere</strong>.{' '}
          <strong>Pixel Sphere</strong> (
          <a
            href="https://github.com/PixelSphereApps"
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal-700 hover:underline"
          >
            github.com/PixelSphereApps
          </a>
          , founded by <strong>Aditya Yadav</strong>) acts solely as the software developer and
          technical maintainer.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          2. Information Processed by the Platform
        </h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Agency Staff Accounts:</strong> Full name, email address, role
            (<code>owner_admin</code> or <code>employee</code>), and granular feature permissions
            used for authentication and access control.
          </li>
          <li>
            <strong>Hospital Directory:</strong> Hospital name, unique hospital code, group
            tier, contact person, address, city, PIN code, phone number, email, and internal notes
            entered by the agency.
          </li>
          <li>
            <strong>Product &amp; Pricing Records:</strong> Medicine names, SKUs, Cost Price (CP),
            Selling Price (SP), MRP, pricing history, and stock movement audit logs.
          </li>
          <li>
            <strong>Public QR Catalogue Visitors:</strong> Hospitals and buyers viewing{' '}
            <code>/catalogue/[token]</code> do <strong>not</strong> log in, create accounts, or
            submit personal data. No advertising or third-party tracking cookies are used. Client
            IP addresses may be processed transiently in memory solely for rate-limiting and abuse
            prevention.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          3. Security &amp; Confidential Data Isolation
        </h2>
        <p>
          All database tables are protected by PostgreSQL Row Level Security (RLS). Public QR
          catalogue endpoints execute a whitelisted <code>SECURITY DEFINER</code> function that
          returns only approved Selling Prices (SP), MRP, and product metadata.{' '}
          <strong>Cost Price (CP)</strong>, profit margins, internal stock quantities, and private
          hospital notes are strictly isolated and never exposed to public visitors or
          unauthorized employees.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">
          4. Data Retention, Deletion &amp; Contact
        </h2>
        <p>
          Business records remain under the control of the subscribing Medical Agency and may be
          archived, exported, or deleted by the Agency Owner/Admin at any time. Partner hospitals
          seeking updates or removal of their directory details should contact their distributing
          medical agency directly. For software or security inquiries, contact{' '}
          <strong>Pixel Sphere</strong> at{' '}
          <a
            href="https://github.com/PixelSphereApps"
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal-700 hover:underline"
          >
            github.com/PixelSphereApps
          </a>
          .
        </p>
      </section>
    </article>
  );
}
