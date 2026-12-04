import { redirect } from 'next/navigation';
import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { hasStaffPermission } from '@/lib/utils';
import {
  BulkImportManager,
  type ExistingMedicinePriceRef,
} from '@/components/modules/bulk-import-manager';
import type { MedicineGroup } from '@/types/database';

export default async function BulkImportPage() {
  const profile = await getCurrentStaffProfile();
  if (!hasStaffPermission(profile, 'can_import_bulk')) {
    redirect('/dashboard');
  }

  const canViewCost = hasStaffPermission(profile, 'can_view_cost_price');
  const supabase = await createClient();

  const medCols = canViewCost
    ? 'id, sku, name, cost_price, default_selling_price, mrp'
    : 'id, sku, name, default_selling_price, mrp';

  const [{ data: medicines }, { data: groups }] = await Promise.all([
    supabase.from('medicines').select(medCols),
    supabase.from('medicine_groups').select('*').order('name'),
  ]);

  return (
    <div className="space-y-6">
      <BulkImportManager
        existingMedicines={(medicines ?? []) as unknown as ExistingMedicinePriceRef[]}
        groups={(groups ?? []) as MedicineGroup[]}
        canViewCost={canViewCost}
      />
    </div>
  );
}
