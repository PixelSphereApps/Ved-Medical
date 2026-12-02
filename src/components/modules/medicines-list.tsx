'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, Plus, Archive, RotateCcw, Pencil, X, Eye } from 'lucide-react';
import type { Medicine, MedicineGroup } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

export function MedicinesList({
  initialMedicines,
  groups: initialGroups,
  canViewCost,
  canManage,
}: {
  initialMedicines: Medicine[];
  groups: MedicineGroup[];
  canViewCost: boolean;
  canManage: boolean;
}) {
  const [medicines, setMedicines] = useState<Medicine[]>(initialMedicines);
  const [groups, setGroups] = useState<MedicineGroup[]>(initialGroups);
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active');
  const [sortBy, setSortBy] = useState<'name' | 'price_asc' | 'price_desc'>('name');
  const [page, setPage] = useState(1);
  const pageSize = 25;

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
      }

      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save medicine.');
    } finally {
      setSaving(false);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = medicines.filter((m) => {
      if (statusFilter === 'active' && !m.is_active) return false;
      if (statusFilter === 'archived' && m.is_active) return false;
      if (groupFilter !== 'all' && m.medicine_group_id !== groupFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        (m.generic_name ?? '').toLowerCase().includes(q) ||
        (m.manufacturer ?? '').toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'price_asc') return Number(a.default_selling_price) - Number(b.default_selling_price);
      if (sortBy === 'price_desc') return Number(b.default_selling_price) - Number(a.default_selling_price);
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [medicines, query, groupFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  async function toggleArchive(m: Medicine) {
    const nextActive = !m.is_active;
    setMedicines((prev) =>
      prev.map((item) => (item.id === m.id ? { ...item, is_active: nextActive } : item))
    );
    const supabase = createClient();
    await supabase.from('medicines').update({ is_active: nextActive }).eq('id', m.id);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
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
            className="w-auto min-w-[150px]"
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
            className="w-auto"
          >
            <option value="active">Active</option>
            <option value="archived">Archived</option>
            <option value="all">All</option>
          </Select>
          <Select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="w-auto"
          >
            <option value="name">Name (A–Z)</option>
            <option value="price_asc">SP: Low → High</option>
            <option value="price_desc">SP: High → Low</option>
          </Select>
        </div>

        {canManage && (
          <Button onClick={openAddModal}>
            <Plus className="h-4 w-4" />
            Quick Add Medicine
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {paginated.length === 0 ? (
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
                {paginated.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{m.name}</div>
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
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {(page - 1) * pageSize + 1}–
            {Math.min(page * pageSize, filtered.length)} of {filtered.length}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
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
            <form onSubmit={handleQuickSave} className="p-5 space-y-4">
              {formError && (
                <div className="rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-800">
                  {formError}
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
