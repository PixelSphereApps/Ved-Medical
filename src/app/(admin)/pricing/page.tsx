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

export default async function PricingPage() {
  const profile = await getCurrentStaffProfile();
  if (!hasStaffPermission(profile, 'can_manage_pricing')) {
    redirect('/dashboard');
  }

  const supabase = await createClient();

  const [
    { data: medicines },
    { data: hospitalGroups },
    { data: hospitals },
    { data: groupPrices },
    { data: hospitalPrices },
  ] = await Promise.all([
    supabase
      .from('medicines')
      .select('id, sku, name, default_selling_price, mrp')
      .eq('is_active', true)
      .order('name'),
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Pricing Management
        </h1>
        <p className="text-sm text-slate-500">
          Configure default, hospital-group, and individual hospital selling prices in ₹ (INR).
        </p>
      </div>

      <PricingManager
        medicines={(medicines ?? []) as PricingMedicineRow[]}
        hospitalGroups={(hospitalGroups ?? []) as HospitalGroup[]}
        hospitals={(hospitals ?? []) as Hospital[]}
        initialGroupPrices={(groupPrices ?? []) as GroupPriceRule[]}
        initialHospitalPrices={(hospitalPrices ?? []) as HospitalPriceRule[]}
      />
    </div>
  );
}
