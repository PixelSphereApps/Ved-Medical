import { notFound } from 'next/navigation';
import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { formatDateTime, formatINR, hasStaffPermission } from '@/lib/utils';
import { MedicineForm } from '@/components/modules/medicine-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Medicine, MedicineGroup } from '@/types/database';

export default async function MedicineDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getCurrentStaffProfile();
  const supabase = await createClient();
  const canViewCost = hasStaffPermission(profile, 'can_view_cost_price');
  const canManage = hasStaffPermission(profile, 'can_manage_medicines');

  const selectCols = canViewCost
    ? '*'
    : 'id, sku, name, generic_name, manufacturer, medicine_group_id, strength, dosage_form, pack_size, unit, hsn_code, gst_rate, barcode, description, image_url, default_selling_price, mrp, available_quantity, stock_unit, minimum_stock, is_active, created_at, updated_at';

  const [{ data: medicine }, { data: groups }, { data: priceHistory }, { data: stockHistory }] =
    await Promise.all([
      supabase.from('medicines').select(selectCols).eq('id', id).single(),
      supabase.from('medicine_groups').select('*').order('name'),
      supabase
        .from('medicine_price_history')
        .select('*, profiles(full_name), hospitals(name), hospital_groups(name)')
        .eq('medicine_id', id)
        .order('changed_at', { ascending: false })
        .limit(20),
      supabase
        .from('stock_movements')
        .select('*, profiles(full_name)')
        .eq('medicine_id', id)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

  if (!medicine) notFound();
  const med = medicine as unknown as Medicine;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {med.name}
          </h1>
          <p className="text-sm text-slate-500">
            SKU: {med.sku} &middot; Current Stock:{' '}
            <span className="font-semibold text-emerald-900">
              {med.available_quantity} {med.stock_unit}
            </span>
          </p>
        </div>
        <Badge variant={med.is_active ? 'default' : 'secondary'}>
          {med.is_active ? 'Active' : 'Archived'}
        </Badge>
      </div>

      <MedicineForm
        groups={(groups ?? []) as MedicineGroup[]}
        medicine={med}
        canViewCost={canViewCost}
        canManage={canManage}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Price History */}
        <Card>
          <CardHeader>
            <CardTitle>Price History</CardTitle>
          </CardHeader>
          <CardContent>
            {!priceHistory || priceHistory.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No price changes recorded.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {priceHistory
                  .filter((p) => canViewCost || p.price_type !== 'cost')
                  .map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold uppercase text-teal-800">
                          {p.price_type}
                        </span>
                        {(p.hospitals as { name: string } | null)?.name && (
                          <span className="text-slate-500">
                            {' '}
                            ({(p.hospitals as { name: string }).name})
                          </span>
                        )}
                        {(p.hospital_groups as { name: string } | null)?.name && (
                          <span className="text-slate-500">
                            {' '}
                            ({(p.hospital_groups as { name: string }).name})
                          </span>
                        )}
                        <div className="text-slate-400 mt-0.5">
                          {formatDateTime(p.changed_at)} &middot;{' '}
                          {(p.profiles as { full_name: string } | null)?.full_name ?? 'System'}
                        </div>
                      </div>
                      <div>
                        {p.old_price !== null && (
                          <span className="text-slate-400 line-through mr-1.5">
                            {formatINR(p.old_price)}
                          </span>
                        )}
                        <span className="font-semibold text-slate-900">
                          {formatINR(p.new_price)}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stock Movement History */}
        <Card>
          <CardHeader>
            <CardTitle>Stock Movement History</CardTitle>
          </CardHeader>
          <CardContent>
            {!stockHistory || stockHistory.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No stock movements recorded.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {stockHistory.map((mv) => (
                  <div key={mv.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold capitalize text-slate-800">
                        {mv.movement_type.replace('_', ' ')}
                      </span>
                      {mv.reference && (
                        <span className="text-slate-500"> &middot; Ref: {mv.reference}</span>
                      )}
                      <div className="text-slate-400 mt-0.5">
                        {formatDateTime(mv.created_at)} &middot;{' '}
                        {(mv.profiles as { full_name: string } | null)?.full_name ?? 'Staff'}
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant={Number(mv.quantity_delta) >= 0 ? 'default' : 'warning'}>
                        {Number(mv.quantity_delta) >= 0 ? '+' : ''}
                        {mv.quantity_delta}
                      </Badge>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Bal: {mv.balance_after}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
