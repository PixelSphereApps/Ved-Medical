import { redirect } from 'next/navigation';
import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { hasStaffPermission } from '@/lib/utils';
import { MedicineForm } from '@/components/modules/medicine-form';
import type { MedicineGroup } from '@/types/database';

export default async function AddMedicinePage() {
  const profile = await getCurrentStaffProfile();
  const canManage = hasStaffPermission(profile, 'can_manage_medicines');
  if (!canManage) redirect('/medicines');

  const canViewCost = hasStaffPermission(profile, 'can_view_cost_price');
  const supabase = await createClient();
  const { data: groups } = await supabase
    .from('medicine_groups')
    .select('*')
    .eq('is_active', true)
    .order('name');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Add Medicine</h1>
        <p className="text-sm text-slate-500">
          Register a new pharmaceutical product in the Ved Medical Agency catalogue.
        </p>
      </div>

      <MedicineForm
        groups={(groups ?? []) as MedicineGroup[]}
        canViewCost={canViewCost}
        canManage={canManage}
      />
    </div>
  );
}
