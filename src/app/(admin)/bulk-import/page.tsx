import { redirect } from 'next/navigation';
import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { hasStaffPermission } from '@/lib/utils';
import { BulkImportManager } from '@/components/modules/bulk-import-manager';
import type { MedicineGroup } from '@/types/database';

export default async function BulkImportPage() {
  const profile = await getCurrentStaffProfile();
  if (!hasStaffPermission(profile, 'can_import_bulk')) {
    redirect('/dashboard');
  }

  const canViewCost = hasStaffPermission(profile, 'can_view_cost_price');
  const supabase = await createClient();

  const [{ data: medicines }, { data: groups }] = await Promise.all([
    supabase.from('medicines').select('sku'),
    supabase.from('medicine_groups').select('*').order('name'),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Bulk Medicine Import
        </h1>
        <p className="text-sm text-slate-500">
          Upload Excel (.xlsx) or CSV files to validate and import medicines in bulk.
        </p>
      </div>

      <BulkImportManager
        existingSkus={(medicines ?? []).map((m) => m.sku)}
        groups={(groups ?? []) as MedicineGroup[]}
        canViewCost={canViewCost}
      />
    </div>
  );
}
