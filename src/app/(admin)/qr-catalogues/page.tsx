import { redirect } from 'next/navigation';
import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { hasStaffPermission } from '@/lib/utils';
import {
  QrCataloguesManager,
  type HospitalWithQr,
} from '@/components/modules/qr-catalogues-manager';

export default async function QrCataloguesPage() {
  const profile = await getCurrentStaffProfile();
  if (!hasStaffPermission(profile, 'can_manage_qr')) {
    redirect('/dashboard');
  }

  const supabase = await createClient();
  const { data: hospitals } = await supabase
    .from('hospitals')
    .select('*, hospital_groups(id, name), hospital_catalogues(*)')
    .eq('is_active', true)
    .order('name');

  const enriched: HospitalWithQr[] = (hospitals ?? []).map((h) => {
    const raw = h.hospital_catalogues;
    const cat = Array.isArray(raw) ? raw[0] ?? null : raw ?? null;
    return {
      ...h,
      catalogue: cat,
    } as HospitalWithQr;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Hospital QR Catalogues
        </h1>
        <p className="text-sm text-slate-500">
          Generate, download (PNG/PDF), share via WhatsApp, or revoke hospital-specific QR links.
        </p>
      </div>

      <QrCataloguesManager
        initialHospitals={enriched}
        appUrl={process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}
      />
    </div>
  );
}
