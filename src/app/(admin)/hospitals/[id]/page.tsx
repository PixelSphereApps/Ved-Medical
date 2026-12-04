import { notFound } from 'next/navigation';
import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { hasStaffPermission } from '@/lib/utils';
import { HospitalForm } from '@/components/modules/hospital-form';
import {
  HospitalCatalogueControls,
  type HospitalCatalogueMedicineRow,
} from '@/components/modules/hospital-catalogue-controls';
import type {
  AvailabilityStatus,
  Hospital,
  HospitalCatalogue,
  HospitalGroup,
} from '@/types/database';

function isEffective(from: string | null, to: string | null): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (from && from > today) return false;
  if (to && to < today) return false;
  return true;
}

export default async function HospitalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getCurrentStaffProfile();
  const supabase = await createClient();
  const canManage = hasStaffPermission(profile, 'can_manage_hospitals');
  const canManageQr =
    hasStaffPermission(profile, 'can_manage_qr') || canManage;

  const [
    { data: hospital },
    { data: groups },
    { data: catalogue },
    { data: medicines },
    { data: hospPrices },
    { data: groupPrices },
    { data: catControls },
  ] = await Promise.all([
    supabase.from('hospitals').select('*').eq('id', id).single(),
    supabase.from('hospital_groups').select('*').order('name'),
    supabase.from('hospital_catalogues').select('*').eq('hospital_id', id).maybeSingle(),
    supabase
      .from('medicines')
      .select('id, name, sku, default_selling_price, mrp, medicine_groups(name)')
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('hospital_medicine_prices')
      .select('*')
      .eq('hospital_id', id)
      .eq('is_active', true),
    supabase.from('hospital_group_medicine_prices').select('*').eq('is_active', true),
    supabase.from('catalogue_medicines').select('*').eq('hospital_id', id),
  ]);

  if (!hospital) notFound();
  const hosp = hospital as Hospital;

  const hospPriceMap = new Map<string, number>();
  for (const p of hospPrices ?? []) {
    if (isEffective(p.effective_from, p.effective_to) && !hospPriceMap.has(p.medicine_id)) {
      hospPriceMap.set(p.medicine_id, Number(p.selling_price));
    }
  }

  const groupPriceMap = new Map<string, number>();
  for (const p of groupPrices ?? []) {
    if (
      p.hospital_group_id === hosp.hospital_group_id &&
      isEffective(p.effective_from, p.effective_to) &&
      !groupPriceMap.has(p.medicine_id)
    ) {
      groupPriceMap.set(p.medicine_id, Number(p.selling_price));
    }
  }

  const controlMap = new Map(
    (catControls ?? []).map((c) => [c.medicine_id, c])
  );

  const items: HospitalCatalogueMedicineRow[] = (medicines ?? []).map((m) => {
    const hPrice = hospPriceMap.get(m.id);
    const gPrice = groupPriceMap.get(m.id);
    let resolved_price = Number(m.default_selling_price);
    let price_source: 'hospital' | 'group' | 'default' = 'default';
    if (hPrice !== undefined) {
      resolved_price = hPrice;
      price_source = 'hospital';
    } else if (gPrice !== undefined) {
      resolved_price = gPrice;
      price_source = 'group';
    }

    const ctrl = controlMap.get(m.id);
    return {
      medicine_id: m.id,
      name: m.name,
      sku: m.sku,
      group_name: (m.medicine_groups as unknown as { name: string } | null)?.name ?? '—',
      resolved_price,
      price_source,
      mrp: m.mrp !== null ? Number(m.mrp) : null,
      is_visible: ctrl ? ctrl.is_visible : true,
      availability_status: (ctrl?.availability_status ?? 'auto') as AvailabilityStatus,
    };
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {hosp.name}
        </h1>
        <p className="text-sm text-slate-500">
          Hospital Code: <span className="font-mono">{hosp.hospital_code}</span>
        </p>
      </div>

      <HospitalForm
        groups={(groups ?? []) as HospitalGroup[]}
        hospital={hosp}
        canManage={canManage}
      />

      <HospitalCatalogueControls
        hospitalId={hosp.id}
        hospitalName={hosp.name}
        initialCatalogue={(catalogue as HospitalCatalogue) ?? null}
        initialItems={items}
        canManageQr={canManageQr}
      />
    </div>
  );
}
