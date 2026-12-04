'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Plus,
  Archive,
  RotateCcw,
  Pencil,
  X,
  Eye,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import type { Medicine, MedicineGroup } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

const PAGE_SIZE = 25;

export function MedicinesList({
  initialMedicines,
  initialTotal,
  groups: initialGroups,
  canViewCost,
  canManage,
}: {
  initialMedicines: Medicine[];
  initialTotal: number;
  groups: MedicineGroup[];
  canViewCost: boolean;
  canManage: boolean;
}) {
  const [medicines, setMedicines] = useState<Medicine[]>(initialMedicines);
  const [totalCount, setTotalCount] = useState<number>(initialTotal);
  const [groups, setGroups] = useState<MedicineGroup[]>(initialGroups);
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active');
  const [sortBy, setSortBy] = useState<'name' | 'price_asc' | 'price_desc'>('name');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const isFirstRender = useRef(true);

  // Quick Add / Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<Medicine | null>(null);
  const [mName, setMName] = useState('');
  const [mSku, setMSku] = useState('');
  const [mGroupId, setMGroupId] = useState('');
  const [mNewGroup, setMNewGroup] = useState('');
  const [mPack, setMPack] = useState('');
  const [mUnit, setMUnit] = useState('Strip');
  const [mCp, setMCp] = useState('0');
  const [mSp, setMSp] = useState('0');
  const [mMrp, setMMrp] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchMedicines = useCallback(
    async (
      targetPage: number,
      qVal: string,
      grpVal: string,
      statVal: 'active' | 'archived' | 'all',
      sortVal: 'name' | 'price_asc' | 'price_desc'
    ) => {
      setLoading(true);
      const supabase = createClient();
      const selectCols = canViewCost
        ? '*, medicine_groups(id, name)'
        : 'id, sku, name, generic_name, manufacturer, medicine_group_id, strength, dosage_form, pack_size, unit, hsn_code, gst_rate, barcode, description, image_url, default_selling_price, mrp, available_quantity, stock_unit, minimum_stock, is_active, created_at, updated_at, medicine_groups(id, name)';

      let req = supabase.from('medicines').select(selectCols, { count: 'exact' });

      if (statVal === 'active') req = req.eq('is_active', true);
      if (statVal === 'archived') req = req.eq('is_active', false);
      if (grpVal !== 'all') req = req.eq('medicine_group_id', grpVal);

      const cleanQ = qVal.trim();
      if (cleanQ) {
        req = req.or(
          `name.ilike.%${cleanQ}%,sku.ilike.%${cleanQ}%,generic_name.ilike.%${cleanQ}%,manufacturer.ilike.%${cleanQ}%`
        );
      }

      if (sortVal === 'price_asc') {
        req = req.order('default_selling_price', { ascending: true });
      } else if (sortVal === 'price_desc') {
        req = req.order('default_selling_price', { ascending: false });
      } else {
        req = req.order('name', { ascending: true });
      }

      const from = (targetPage - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data, count } = await req.range(from, to);

      setMedicines((data ?? []) as unknown as Medicine[]);
      setTotalCount(count ?? (data?.length ?? 0));
      setLoading(false);
    },
    [canViewCost]
  );

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      fetchMedicines(page, query, groupFilter, statusFilter, sortBy);
    }, 250);
    return () => clearTimeout(timer);
  }, [page, query, groupFilter, statusFilter, sortBy, fetchMedicines]);

  // Live CP / SP / MRP Guardrails
  const parsedCp = Number(mCp);
  const parsedSp = Number(mSp);
  const parsedMrp = mMrp.trim() === '' ? null : Number(mMrp);
  const modalWarnings: string[] = [];
  if (
    canViewCost &&
    mSp !== '' &&
    !Number.isNaN(parsedSp) &&
    !Number.isNaN(parsedCp) &&
    parsedSp <= parsedCp
  ) {
    modalWarnings.push(
      'Selling Price (SP) is less than or equal to Cost Price (CP) — zero or negative margin.'
    );
  }
  if (
    parsedMrp !== null &&
    !Number.isNaN(parsedMrp) &&
    !Number.isNaN(parsedSp) &&
    parsedSp > parsedMrp
  ) {
    modalWarnings.push('Compliance Risk: Selling Price (SP) exceeds MRP.');
  }

  function openAddModal() {
    setEditingMed(null);
    setMName('');
    setMSku('');
    setMGroupId(groups[0]?.id ?? '__new__');
    setMNewGroup('');
    setMPack('');
    setMUnit('Strip');
    setMCp('0');
    setMSp('0');
    setMMrp('');
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(m: Medicine) {
    setEditingMed(m);
    setMName(m.name);
    setMSku(m.sku);
    setMGroupId(m.medicine_group_id);
    setMNewGroup('');
    setMPack(m.pack_size ?? '');
    setMUnit(m.unit);
    setMCp(String(m.cost_price ?? 0));
    setMSp(String(m.default_selling_price));
    setMMrp(m.mrp !== null && m.mrp !== undefined ? String(m.mrp) : '');
    setFormError(null);
    setModalOpen(true);
  }

  async function handleQuickSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const sp = Number(mSp);
    const cp = Number(mCp);
    const mrp = mMrp.trim() === '' ? null : Number(mMrp);

    if (!mName.trim() || !mSku.trim()) {
      setFormError('Medicine name and SKU are required.');
      return;
    }
    if (Number.isNaN(sp) || sp < 0 || (canViewCost && (Number.isNaN(cp) || cp < 0))) {
      setFormError('Prices must be valid non-negative numbers.');
      return;
    }

    setSaving(true);
    const supabase = createClient();

    try {
      let targetGroupId = mGroupId;
      let targetGroupName = groups.find((g) => g.id === mGroupId)?.name ?? 'General';

      if (mGroupId === '__new__' || !targetGroupId) {
        const gName = mNewGroup.trim() || 'General Medicines';
        const existing = groups.find(
          (g) => g.name.toLowerCase() === gName.toLowerCase()
        );
        if (existing) {
          targetGroupId = existing.id;
          targetGroupName = existing.name;
        } else {
          const { data: newGrp, error: gErr } = await supabase
            .from('medicine_groups')
            .insert({ name: gName })
            .select()
            .single();
          if (gErr) throw gErr;
          targetGroupId = newGrp.id;
          targetGroupName = newGrp.name;
          setGroups((prev) => [...prev, newGrp as MedicineGroup]);
        }
      }

      const payload: Record<string, unknown> = {
        name: mName.trim(),
        sku: mSku.trim().toUpperCase(),
        medicine_group_id: targetGroupId,
        pack_size: mPack.trim() || null,
        unit: mUnit.trim() || 'Strip',
        default_selling_price: sp,
        mrp,
      };
      if (canViewCost) payload.cost_price = cp;

      if (editingMed) {
        const { data: updated, error: dbErr } = await supabase
          .from('medicines')
          .update(payload)
          .eq('id', editingMed.id)
          .select()
          .single();
        if (dbErr) throw dbErr;

        setMedicines((prev) =>
          prev.map((item) =>
            item.id === editingMed.id
              ? {
                  ...item,
                  ...(updated as Medicine),
                  medicine_groups: { id: targetGroupId, name: targetGroupName },
                }
              : item
          )
        );
      } else {
        const { data: inserted, error: dbErr } = await supabase
          .from('medicines')
          .insert(payload)
          .select()
          .single();
        if (dbErr) throw dbErr;

        setMedicines((prev) => [
          {
            ...(inserted as Medicine),
            medicine_groups: { id: targetGroupId, name: targetGroupName },
          },
          ...prev,
        ]);
        setTotalCount((c) => c + 1);
      }

      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save medicine.');
    } finally {
      setSaving(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  async function toggleArchive(m: Medicine) {
    const nextActive = !m.is_active;
    setMedicines((prev) =>
      prev.map((item) => (item.id === m.id ? { ...item, is_active: nextActive } : item))
    );
    const supabase = createClient();
    await supabase.from('medicines').update({ is_active: nextActive }).eq('id', m.id);
    fetchMedicines(page, query, groupFilter, statusFilter, sortBy);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-1 sm:flex-wrap">
          <div className="relative col-span-2 sm:flex-1 sm:min-w-48">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search medicine name, SKU, company..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>
          <Select
            value={groupFilter}
            onChange={(e) => {
              setGroupFilter(e.target.value);
              setPage(1);
            }}
            className="col-span-2 sm:w-44"
          >
            <option value="all">All Categories</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'active' | 'archived' | 'all');
              setPage(1);
            }}
            className="w-full sm:w-auto"
          >
            <option value="active">Active</option>
            <option value="archived">Archived</option>
            <option value="all">All</option>
          </Select>
          <Select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="w-full sm:w-auto"
          >
            <option value="name">Name (A–Z)</option>
            <option value="price_asc">SP: Low → High</option>
            <option value="price_desc">SP: High → Low</option>
          </Select>
        </div>

        {canManage && (
          <Button onClick={openAddModal} className="w-full sm:w-auto">
            <Plus className="h-4 w-4" />
            Quick Add Medicine
          </Button>
        )}
      </div>

      {/* Mobile Card List (< md) */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <Card>
            <CardContent className="p-6 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
              <span>Loading medicines...</span>
            </CardContent>
          </Card>
        ) : medicines.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-slate-500">
              No medicines match your current filters.
            </CardContent>
          </Card>
        ) : (
          medicines.map((m) => {
            const cp = Number(m.cost_price ?? 0);
            const sp = Number(m.default_selling_price ?? 0);
            const mrp = m.mrp !== null && m.mrp !== undefined ? Number(m.mrp) : null;
            const lowMargin = canViewCost && sp <= cp;
            const overMrp = mrp !== null && sp > mrp;

            return (
              <Card key={m.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900">{m.name}</div>
                      <div className="text-xs text-slate-500">
                        {m.sku}
                        {m.pack_size ? ` · ${m.pack_size}` : ''}
                      </div>
                    </div>
                    <Badge variant="outline" className="shrink-0">
                      {m.medicine_groups?.name ?? '—'}
                    </Badge>
                  </div>

                  {(lowMargin || overMrp) && (
                    <div className="flex flex-wrap gap-1.5">
                      {lowMargin && <Badge variant="warning">Low Margin</Badge>}
                      {overMrp && <Badge variant="destructive">SP &gt; MRP</Badge>}
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-xs">
                    {canViewCost && (
                      <div>
                        <div className="text-[10px] text-slate-400">CP</div>
                        <div className="font-medium text-slate-700">{formatINR(m.cost_price)}</div>
                      </div>
                    )}
                    <div>
                      <div className="text-[10px] text-slate-400">SP</div>
                      <div className="font-semibold text-emerald-900">
                        {formatINR(m.default_selling_price)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">MRP</div>
                      <div className="font-medium text-slate-700">{formatINR(m.mrp)}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    {canManage && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditModal(m)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                    )}
                    <Link href={`/medicines/${m.id}`}>
                      <Button size="sm" variant="outline">
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </Button>
                    </Link>
                    {canManage && (
                      <Button
                        size="sm"
                        variant="ghost"
                        title={m.is_active ? 'Archive' : 'Restore'}
                        onClick={() => toggleArchive(m)}
                      >
                        {m.is_active ? (
                          <Archive className="h-3.5 w-3.5 text-slate-400" />
                        ) : (
                          <RotateCcw className="h-3.5 w-3.5 text-teal-700" />
                        )}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Desktop Table (>= md) */}
      <Card className="hidden md:block">
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
              <span>Loading medicines...</span>
            </div>
          ) : medicines.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No medicines match your current filters.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-medium">Medicine</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  {canViewCost && <th className="px-4 py-3 font-medium text-right">CP (Cost)</th>}
                  <th className="px-4 py-3 font-medium text-right">SP (Selling)</th>
                  <th className="px-4 py-3 font-medium text-right">MRP</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {medicines.map((m) => {
                  const cp = Number(m.cost_price ?? 0);
                  const sp = Number(m.default_selling_price ?? 0);
                  const mrp = m.mrp !== null && m.mrp !== undefined ? Number(m.mrp) : null;
                  const lowMargin = canViewCost && sp <= cp;
                  const overMrp = mrp !== null && sp > mrp;

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-slate-900">{m.name}</span>
                          {lowMargin && (
                            <Badge variant="warning" title="SP is less than or equal to CP">
                              Low Margin
                            </Badge>
                          )}
                          {overMrp && (
                            <Badge variant="destructive" title="SP exceeds MRP">
                              SP &gt; MRP
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          {m.sku}
                          {m.pack_size ? ` · ${m.pack_size}` : ''}
                          {m.unit ? ` (${m.unit})` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline">
                          {m.medicine_groups?.name ?? '—'}
                        </Badge>
                      </td>
                      {canViewCost && (
                        <td className="px-4 py-3 text-right text-slate-600">
                          {formatINR(m.cost_price)}
                        </td>
                      )}
                      <td className="px-4 py-3 text-right font-semibold text-emerald-900">
                        {formatINR(m.default_selling_price)}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600">
                        {formatINR(m.mrp)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {canManage && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditModal(m)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                          )}
                          <Link href={`/medicines/${m.id}`}>
                            <Button size="sm" variant="ghost" title="Full Details">
                              <Eye className="h-3.5 w-3.5 text-slate-500" />
                            </Button>
                          </Link>
                          {canManage && (
                            <Button
                              size="sm"
                              variant="ghost"
                              title={m.is_active ? 'Archive' : 'Restore'}
                              onClick={() => toggleArchive(m)}
                            >
                              {m.is_active ? (
                                <Archive className="h-3.5 w-3.5 text-slate-400" />
                              ) : (
                                <RotateCcw className="h-3.5 w-3.5 text-teal-700" />
                              )}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {(page - 1) * PAGE_SIZE + 1}–
            {Math.min(page * PAGE_SIZE, totalCount)} of {totalCount}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Quick Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                {editingMed ? 'Edit Medicine Prices' : 'Quick Add Medicine'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleQuickSave} className="p-4 sm:p-6 space-y-4">
              {formError && (
                <div className="rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-800">
                  {formError}
                </div>
              )}

              {modalWarnings.length > 0 && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <ul className="space-y-0.5">
                    {modalWarnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1 sm:col-span-2">
                  <Label>Medicine Name *</Label>
                  <Input
                    required
                    placeholder="e.g., Paracetamol 500mg"
                    value={mName}
                    onChange={(e) => setMName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>SKU / Code *</Label>
                  <Input
                    required
                    placeholder="e.g., VMA-PCM-500"
                    value={mSku}
                    onChange={(e) => setMSku(e.target.value.toUpperCase())}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Category *</Label>
                  <Select
                    value={mGroupId}
                    onChange={(e) => setMGroupId(e.target.value)}
                  >
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                    <option value="__new__">+ New Category</option>
                  </Select>
                </div>
                {mGroupId === '__new__' && (
                  <div className="space-y-1 sm:col-span-2">
                    <Label>New Category Name *</Label>
                    <Input
                      required
                      placeholder="e.g., Antibiotics"
                      value={mNewGroup}
                      onChange={(e) => setMNewGroup(e.target.value)}
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <Label>Pack Size</Label>
                  <Input
                    placeholder="e.g., 10x10"
                    value={mPack}
                    onChange={(e) => setMPack(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Unit *</Label>
                  <Input
                    required
                    placeholder="Box / Strip"
                    value={mUnit}
                    onChange={(e) => setMUnit(e.target.value)}
                  />
                </div>
                {canViewCost && (
                  <div className="space-y-1">
                    <Label>CP (Cost ₹)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={mCp}
                      onChange={(e) => setMCp(e.target.value)}
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <Label>SP (Selling ₹) *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={mSp}
                    onChange={(e) => setMSp(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>MRP (₹)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Optional"
                    value={mMrp}
                    onChange={(e) => setMMrp(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : editingMed ? 'Save Changes' : 'Add Medicine'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
