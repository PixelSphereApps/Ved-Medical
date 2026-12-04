import { redirect } from 'next/navigation';
import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { hasStaffPermission } from '@/lib/utils';
import {
  PricingManager,
  type GroupPriceRule,
  type HospitalPriceRule,
  type PricingMedicineRow,
} from '@/components/modules/pricing-manager';
import type { Hospital, HospitalGroup } from '@/types/database';

const PAGE_SIZE = 25;

export default async function PricingPage() {
  const profile = await getCurrentStaffProfile();
  if (!hasStaffPermission(profile, 'can_manage_pricing')) {
    redirect('/dashboard');
  }

  const canViewCost = hasStaffPermission(profile, 'can_view_cost_price');
  const supabase = await createClient();

  const medCols = canViewCost
    ? 'id, sku, name, cost_price, default_selling_price, mrp'
    : 'id, sku, name, default_selling_price, mrp';

  const [
    { data: medicines, count },
    { data: hospitalGroups },
    { data: hospitals },
    { data: groupPrices },
    { data: hospitalPrices },
  ] = await Promise.all([
    supabase
      .from('medicines')
      .select(medCols, { count: 'exact' })
      .eq('is_active', true)
      .order('name')
      .range(0, PAGE_SIZE - 1),
    supabase.from('hospital_groups').select('*').eq('is_active', true).order('name'),
    supabase.from('hospitals').select('*').eq('is_active', true).order('name'),
    supabase
      .from('hospital_group_medicine_prices')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('hospital_medicine_prices')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
  ]);

  return (
    <div className="space-y-6">
      <PricingManager
        initialMedicines={(medicines ?? []) as unknown as PricingMedicineRow[]}
        initialTotal={count ?? (medicines?.length ?? 0)}
        canViewCost={canViewCost}
        hospitalGroups={(hospitalGroups ?? []) as HospitalGroup[]}
        hospitals={(hospitals ?? []) as Hospital[]}
        initialGroupPrices={(groupPrices ?? []) as GroupPriceRule[]}
        initialHospitalPrices={(hospitalPrices ?? []) as HospitalPriceRule[]}
      />
    </div>
  );
}
