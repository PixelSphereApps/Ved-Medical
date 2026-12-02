'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Boxes, AlertCircle, CheckCircle2, PlusCircle } from 'lucide-react';
import type { StockMovement, StockMovementType } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { stockMovementSchema } from '@/lib/validations/schemas';
import { formatDateTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export interface InventoryMedicineItem {
  id: string;
  sku: string;
  name: string;
  available_quantity: number;
  stock_unit: string;
  minimum_stock: number;
}

export function InventoryManager({
  medicines,
  initialMovements,
  canManage,
}: {
  medicines: InventoryMedicineItem[];
  initialMovements: StockMovement[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [medId, setMedId] = useState(medicines[0]?.id ?? '');
  const [movementType, setMovementType] = useState<StockMovementType>('purchase');
  const [quantity, setQuantity] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const outOfStock = medicines.filter((m) => Number(m.available_quantity) <= 0);
  const lowStock = medicines.filter(
    (m) =>
      Number(m.available_quantity) > 0 &&
      Number(m.available_quantity) <= Number(m.minimum_stock)
  );

  async function handleRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!canManage) return;
    setError(null);
    setSuccess(null);

    const parsed = stockMovementSchema.safeParse({
      medicine_id: medId,
      movement_type: movementType,
      quantity,
      reference: reference || null,
      notes: notes || null,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid movement data.');
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const { error: rpcErr } = await supabase.rpc('record_stock_movement', {
      p_medicine_id: parsed.data.medicine_id,
      p_movement_type: parsed.data.movement_type,
      p_quantity: parsed.data.quantity,
      p_reference: parsed.data.reference ?? null,
      p_notes: parsed.data.notes ?? null,
    });

    if (rpcErr) {
      setError(rpcErr.message);
      setSaving(false);
      return;
    }

    setSuccess('Stock movement recorded and balance updated.');
    setQuantity('');
    setReference('');
    setNotes('');
    setSaving(false);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Alert Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-slate-500">Total Active SKUs</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{medicines.length}</div>
          </CardContent>
        </Card>
        <Card className={lowStock.length > 0 ? 'border-amber-300 bg-amber-50/40' : ''}>
          <CardContent className="p-4">
            <div className="text-xs text-amber-800">Low-Stock Alerts</div>
            <div className="text-2xl font-bold text-amber-900 mt-1">{lowStock.length}</div>
          </CardContent>
        </Card>
        <Card className={outOfStock.length > 0 ? 'border-red-300 bg-red-50/40' : ''}>
          <CardContent className="p-4">
            <div className="text-xs text-red-800">Out-of-Stock</div>
            <div className="text-2xl font-bold text-red-900 mt-1">{outOfStock.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {canManage && (
          <Card className="lg:col-span-1 h-fit">
            <CardHeader>
              <CardTitle>Record Stock Movement</CardTitle>
              <CardDescription>
                All stock changes are audited and concurrency-safe.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRecord} className="space-y-4">
                {error && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}
                {success && (
                  <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{success}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="inv-med">Medicine *</Label>
                  <Select
                    id="inv-med"
                    value={medId}
                    onChange={(e) => setMedId(e.target.value)}
                  >
                    {medicines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.available_quantity} {m.stock_unit})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inv-type">Movement Type *</Label>
                  <Select
                    id="inv-type"
                    value={movementType}
                    onChange={(e) => setMovementType(e.target.value as StockMovementType)}
                  >
                    <option value="purchase">Stock Purchase (+)</option>
                    <option value="opening">Opening Stock (+)</option>
                    <option value="adjustment_in">Adjustment In (+)</option>
                    <option value="sold">Stock Issued / Sold (-)</option>
                    <option value="adjustment_out">Adjustment Out (-)</option>
                    <option value="damaged">Damaged (-)</option>
                    <option value="expired">Expired (-)</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inv-qty">Quantity *</Label>
                  <Input
                    id="inv-qty"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inv-ref">Reference / Invoice No.</Label>
                  <Input
                    id="inv-ref"
                    placeholder="e.g., PO-2026-041"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inv-notes">Notes</Label>
                  <Textarea
                    id="inv-notes"
                    placeholder="Optional batch or reason..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <Button type="submit" disabled={saving} className="w-full">
                  <PlusCircle className="h-4 w-4" />
                  {saving ? 'Recording...' : 'Record Movement'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <Card className={canManage ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Boxes className="h-4 w-4 text-teal-600" />
              Recent Stock Movements
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {initialMovements.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No stock movements recorded yet.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-medium">Medicine</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium text-right">Change</th>
                    <th className="px-4 py-3 font-medium text-right">Balance</th>
                    <th className="px-4 py-3 font-medium">Date &amp; User</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {initialMovements.map((mv) => (
                    <tr key={mv.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">
                          {mv.medicines?.name ?? 'Medicine'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {mv.reference ? `Ref: ${mv.reference}` : mv.medicines?.sku}
                        </div>
                      </td>
                      <td className="px-4 py-3 capitalize text-xs">
                        {mv.movement_type.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Badge variant={Number(mv.quantity_delta) >= 0 ? 'default' : 'warning'}>
                          {Number(mv.quantity_delta) >= 0 ? '+' : ''}
                          {mv.quantity_delta}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-800">
                        {mv.balance_after} {mv.medicines?.stock_unit ?? ''}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        <div>{formatDateTime(mv.created_at)}</div>
                        <div>{mv.profiles?.full_name ?? 'Staff'}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
