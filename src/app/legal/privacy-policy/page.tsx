import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy | Ved Medical Agency',
};

export default function PrivacyPolicyPage() {
  return (
    <article className="space-y-5 text-sm text-slate-700 leading-relaxed">
      <div className="border-b border-slate-100 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">Privacy Policy</h1>
        <p className="text-xs text-slate-500 mt-1">
          Ved Medical Agency &middot; Bhadohi, Uttar Pradesh – 221409
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">1. Data Controller &amp; Maintainer</h2>
        <p>
          <strong>Ved Medical Agency</strong> (Bhadohi, UP – 221409), requested by{' '}
          <strong>Ved Prakash Maurya</strong>, is the owner and controller of all business,
          hospital, and product data stored in this system. Technical development and maintenance
          are provided by <strong>Pixel Sphere</strong> (founded by <strong>Aditya Yadav</strong>,{' '}
          <a
            href="https://github.com/PixelSphereApps"
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal-700 hover:underline"
          >
            github.com/PixelSphereApps
          </a>
          ).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">2. Information We Store</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Agency Staff Accounts:</strong> Name, email address, role, and access
            permissions for authenticated staff members.
          </li>
          <li>
            <strong>Hospital Directory:</strong> Hospital name, code, contact person, address,
            phone, and email as entered by Ved Medical Agency for distribution management.
          </li>
          <li>
            <strong>Public QR Catalogue Visitors:</strong> Hospitals scanning their QR code do not
            need to log in or submit personal information. Only standard server request metadata
            (such as IP address for rate-limiting protection) may be processed temporarily.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">3. Data Protection &amp; Isolation</h2>
        <p>
          Internal purchase prices, profit margins, and private agency notes are strictly isolated
          behind authenticated role-based access controls and are never exposed on public QR
          catalogue endpoints. Each hospital catalogue is accessible only via an unguessable
          token that can be revoked or regenerated at any time.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-emerald-950">4. Contact</h2>
        <p>
          For any questions regarding your hospital&apos;s data or catalogue access, please contact{' '}
          <strong>Ved Medical Agency</strong>, Bhadohi, Uttar Pradesh – 221409 (Phone:{' '}
          <a href="tel:+919696485947" className="text-teal-700 hover:underline">
            +91 9696485947
          </a>
          ).
        </p>
      </section>
    </article>
  );
}
