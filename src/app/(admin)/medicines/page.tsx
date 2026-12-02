import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { hasStaffPermission } from '@/lib/utils';
import { MedicinesList } from '@/components/modules/medicines-list';
import type { Medicine, MedicineGroup } from '@/types/database';

export default async function MedicinesPage() {
  const profile = await getCurrentStaffProfile();
  const supabase = await createClient();
  const canViewCost = hasStaffPermission(profile, 'can_view_cost_price');
  const canManage = hasStaffPermission(profile, 'can_manage_medicines');

  const selectCols = canViewCost
    ? '*, medicine_groups(id, name)'
    : 'id, sku, name, generic_name, manufacturer, medicine_group_id, strength, dosage_form, pack_size, unit, hsn_code, gst_rate, barcode, description, image_url, default_selling_price, mrp, available_quantity, stock_unit, minimum_stock, is_active, created_at, updated_at, medicine_groups(id, name)';

  const [{ data: medicines }, { data: groups }] = await Promise.all([
    supabase.from('medicines').select(selectCols).order('name', { ascending: true }),
    supabase.from('medicine_groups').select('*').eq('is_active', true).order('name'),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Medicines</h1>
        <p className="text-sm text-slate-500">
          Manage pharmaceutical products, default selling prices, and stock levels.
        </p>
      </div>

      <MedicinesList
        initialMedicines={(medicines ?? []) as unknown as Medicine[]}
        groups={(groups ?? []) as MedicineGroup[]}
        canViewCost={canViewCost}
        canManage={canManage}
      />
    </div>
  );
}
