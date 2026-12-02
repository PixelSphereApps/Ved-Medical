import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { hasStaffPermission } from '@/lib/utils';
import {
  InventoryManager,
  type InventoryMedicineItem,
} from '@/components/modules/inventory-manager';
import type { StockMovement } from '@/types/database';

export default async function InventoryPage() {
  const profile = await getCurrentStaffProfile();
  const supabase = await createClient();
  const canManage = hasStaffPermission(profile, 'can_manage_stock');

  const [{ data: medicines }, { data: movements }] = await Promise.all([
    supabase
      .from('medicines')
      .select('id, sku, name, available_quantity, stock_unit, minimum_stock')
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('stock_movements')
      .select('*, medicines(id, name, sku, stock_unit), profiles(full_name)')
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Inventory Management
        </h1>
        <p className="text-sm text-slate-500">
          Track stock purchases, sales, damaged/expired items, and low-stock alerts.
        </p>
      </div>

      <InventoryManager
        medicines={(medicines ?? []) as InventoryMedicineItem[]}
        initialMovements={(movements ?? []) as unknown as StockMovement[]}
        canManage={canManage}
      />
    </div>
  );
}
