'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { IndianRupee, CheckCircle2, AlertCircle, Percent, Loader2 } from 'lucide-react';
import type { Hospital, HospitalGroup } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const PAGE_SIZE = 25;

export interface PricingMedicineRow {
  id: string;
  sku: string;
  name: string;
  cost_price?: number;
  default_selling_price: number;
  mrp: number | null;
}

export interface GroupPriceRule {
  id: string;
  hospital_group_id: string;
  medicine_id: string;
  selling_price: number;
  effective_from: string | null;
  effective_to: string | null;
  is_active: boolean;
}

export interface HospitalPriceRule {
  id: string;
  hospital_id: string;
  medicine_id: string;
  selling_price: number;
  effective_from: string | null;
  effective_to: string | null;
  is_active: boolean;
}

export function PricingManager({
  initialMedicines,
  initialTotal,
  canViewCost,
  hospitalGroups,
  hospitals,
  initialGroupPrices,
  initialHospitalPrices,
}: {
  initialMedicines: PricingMedicineRow[];
  initialTotal: number;
  canViewCost: boolean;
  hospitalGroups: HospitalGroup[];
  hospitals: Hospital[];
  initialGroupPrices: GroupPriceRule[];
  initialHospitalPrices: HospitalPriceRule[];
}) {
  const router = useRouter();
  const [medicines, setMedicines] = useState<PricingMedicineRow[]>(initialMedicines);
  const [totalCount, setTotalCount] = useState<number>(initialTotal);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const isFirstRender = useRef(true);

  const [tab, setTab] = useState<'default' | 'group' | 'hospital'>('hospital');
  const [selectedGroupId, setSelectedGroupId] = useState(hospitalGroups[0]?.id ?? '');
  const [selectedHospitalId, setSelectedHospitalId] = useState(hospitals[0]?.id ?? '');
  const [search, setSearch] = useState('');

  const [draftPrices, setDraftPrices] = useState<Record<string, string>>({});
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [bulkPct, setBulkPct] = useState('');

  const [savingId, setSavingId] = useState<string | null>(null);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchMedicines = useCallback(
    async (targetPage: number, qVal: string) => {
      setLoading(true);
      const supabase = createClient();
      const medCols = canViewCost
        ? 'id, sku, name, cost_price, default_selling_price, mrp'
        : 'id, sku, name, default_selling_price, mrp';

      let req = supabase
        .from('medicines')
        .select(medCols, { count: 'exact' })
        .eq('is_active', true)
        .order('name');

      const cleanQ = qVal.trim();
      if (cleanQ) {
        req = req.or(`name.ilike.%${cleanQ}%,sku.ilike.%${cleanQ}%`);
      }

      const from = (targetPage - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data, count } = await req.range(from, to);
      setMedicines((data ?? []) as unknown as PricingMedicineRow[]);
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
      fetchMedicines(page, search);
    }, 250);
    return () => clearTimeout(timer);
  }, [page, search, fetchMedicines]);

  const groupPriceMap = useMemo(() => {
    const map = new Map<string, GroupPriceRule>();
    for (const p of initialGroupPrices) {
      if (p.hospital_group_id === selectedGroupId && p.is_active && !map.has(p.medicine_id)) {
        map.set(p.medicine_id, p);
      }
    }
    return map;
  }, [initialGroupPrices, selectedGroupId]);

  const hospitalPriceMap = useMemo(() => {
    const map = new Map<string, HospitalPriceRule>();
    for (const p of initialHospitalPrices) {
      if (p.hospital_id === selectedHospitalId && p.is_active && !map.has(p.medicine_id)) {
        map.set(p.medicine_id, p);
      }
    }
    return map;
  }, [initialHospitalPrices, selectedHospitalId]);

  const selectedHospital = hospitals.find((h) => h.id === selectedHospitalId);

  const hospGroupFallbackMap = useMemo(() => {
    const map = new Map<string, GroupPriceRule>();
    if (!selectedHospital) return map;
    for (const p of initialGroupPrices) {
      if (
        p.hospital_group_id === selectedHospital.hospital_group_id &&
        p.is_active &&
        !map.has(p.medicine_id)
      ) {
        map.set(p.medicine_id, p);
      }
    }
    return map;
  }, [initialGroupPrices, selectedHospital]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  async function saveSinglePrice(med: PricingMedicineRow) {
    setError(null);
    setMessage(null);
    const raw = draftPrices[med.id];
    const parsed = Number(raw);
    if (raw === undefined || raw === '' || Number.isNaN(parsed) || parsed < 0) {
      setError(`Enter a valid non-negative price for ${med.name}.`);
      return;
    }

    setSavingId(med.id);
    const supabase = createClient();
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id ?? null;

    try {
      if (tab === 'default') {
        const { error: dbErr } = await supabase
          .from('medicines')
          .update({ default_selling_price: parsed })
          .eq('id', med.id);
        if (dbErr) throw dbErr;

        await supabase.from('medicine_price_history').insert({
          medicine_id: med.id,
          price_type: 'default',
          old_price: med.default_selling_price,
          new_price: parsed,
          changed_by: userId,
        });
      } else if (tab === 'group') {
        const existing = groupPriceMap.get(med.id);
        if (existing) {
          await supabase
            .from('hospital_group_medicine_prices')
            .update({ is_active: false })
            .eq('id', existing.id);
        }
        const { error: dbErr } = await supabase
          .from('hospital_group_medicine_prices')
          .insert({
            hospital_group_id: selectedGroupId,
            medicine_id: med.id,
            selling_price: parsed,
            effective_from: effectiveFrom || null,
            effective_to: effectiveTo || null,
            is_active: true,
          });
        if (dbErr) throw dbErr;

        await supabase.from('medicine_price_history').insert({
          medicine_id: med.id,
          hospital_group_id: selectedGroupId,
          price_type: 'group',
          old_price: existing?.selling_price ?? med.default_selling_price,
          new_price: parsed,
          changed_by: userId,
        });
      } else {
        const existing = hospitalPriceMap.get(med.id);
        if (existing) {
          await supabase
            .from('hospital_medicine_prices')
            .update({ is_active: false })
            .eq('id', existing.id);
        }
        const { error: dbErr } = await supabase
          .from('hospital_medicine_prices')
          .insert({
            hospital_id: selectedHospitalId,
            medicine_id: med.id,
            selling_price: parsed,
            effective_from: effectiveFrom || null,
            effective_to: effectiveTo || null,
            is_active: true,
          });
        if (dbErr) throw dbErr;

        await supabase.from('medicine_price_history').insert({
          medicine_id: med.id,
          hospital_id: selectedHospitalId,
          price_type: 'hospital',
          old_price:
            existing?.selling_price ??
            hospGroupFallbackMap.get(med.id)?.selling_price ??
            med.default_selling_price,
          new_price: parsed,
          changed_by: userId,
        });
      }

      setMessage(`Updated price for ${med.name} to ${formatINR(parsed)}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update price.');
    } finally {
      setSavingId(null);
    }
  }

  async function applyBulkPercentage() {
    setError(null);
    setMessage(null);
    const pct = Number(bulkPct);
    if (bulkPct === '' || Number.isNaN(pct) || pct <= -100) {
      setError('Enter a valid percentage adjustment (e.g., 5 or -5).');
      return;
    }

    if (
      !confirm(
        `Apply ${pct > 0 ? '+' : ''}${pct}% price adjustment to ${medicines.length} medicine(s) on this page ("${tab}" tier)?`
      )
    ) {
      return;
    }

    setBulkSaving(true);
    const supabase = createClient();
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id ?? null;

    try {
      for (const med of medicines) {
        const base =
          tab === 'default'
            ? Number(med.default_selling_price)
            : tab === 'group'
            ? Number(groupPriceMap.get(med.id)?.selling_price ?? med.default_selling_price)
            : Number(
                hospitalPriceMap.get(med.id)?.selling_price ??
                  hospGroupFallbackMap.get(med.id)?.selling_price ??
                  med.default_selling_price
              );

        const nextPrice = Math.max(0, Number((base * (1 + pct / 100)).toFixed(2)));

        if (tab === 'default') {
          await supabase
            .from('medicines')
            .update({ default_selling_price: nextPrice })
            .eq('id', med.id);
          await supabase.from('medicine_price_history').insert({
            medicine_id: med.id,
            price_type: 'default',
            old_price: base,
            new_price: nextPrice,
            changed_by: userId,
          });
        } else if (tab === 'group' && selectedGroupId) {
          const existing = groupPriceMap.get(med.id);
          if (existing) {
            await supabase
              .from('hospital_group_medicine_prices')
              .update({ is_active: false })
              .eq('id', existing.id);
          }
          await supabase.from('hospital_group_medicine_prices').insert({
            hospital_group_id: selectedGroupId,
            medicine_id: med.id,
            selling_price: nextPrice,
            is_active: true,
          });
          await supabase.from('medicine_price_history').insert({
            medicine_id: med.id,
            hospital_group_id: selectedGroupId,
            price_type: 'group',
            old_price: base,
            new_price: nextPrice,
            changed_by: userId,
          });
        } else if (tab === 'hospital' && selectedHospitalId) {
          const existing = hospitalPriceMap.get(med.id);
          if (existing) {
            await supabase
              .from('hospital_medicine_prices')
              .update({ is_active: false })
              .eq('id', existing.id);
          }
          await supabase.from('hospital_medicine_prices').insert({
            hospital_id: selectedHospitalId,
            medicine_id: med.id,
            selling_price: nextPrice,
            is_active: true,
          });
          await supabase.from('medicine_price_history').insert({
            medicine_id: med.id,
            hospital_id: selectedHospitalId,
            price_type: 'hospital',
            old_price: base,
            new_price: nextPrice,
            changed_by: userId,
          });
        }
      }
      setMessage(`Bulk price update (${pct}%) applied to ${medicines.length} medicines.`);
      setBulkPct('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk update failed.');
    } finally {
      setBulkSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Precedence Banner */}
      <Card className="bg-emerald-50/50 border-emerald-200">
        <CardContent className="p-4 text-xs text-emerald-950 flex flex-wrap items-center gap-2">
          <IndianRupee className="h-4 w-4 text-teal-700 shrink-0" />
          <span className="font-semibold">Price Precedence:</span>
          <Badge variant="default">1. Individual Hospital Price</Badge>
          <span>&gt;</span>
          <Badge variant="teal">2. Hospital Group Price</Badge>
          <span>&gt;</span>
          <Badge variant="secondary">3. Default Selling Price</Badge>
        </CardContent>
      </Card>

      {/* Level Tabs */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={tab === 'hospital' ? 'default' : 'outline'}
          onClick={() => setTab('hospital')}
        >
          Individual Hospital Pricing
        </Button>
        <Button
          variant={tab === 'group' ? 'default' : 'outline'}
          onClick={() => setTab('group')}
        >
          Hospital Group Pricing
        </Button>
        <Button
          variant={tab === 'default' ? 'default' : 'outline'}
          onClick={() => setTab('default')}
        >
          Default Selling Prices
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {message && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle>Pricing Rules &amp; Bulk Adjustment</CardTitle>
          <CardDescription>
            Select target tier, optional effective dates, or apply a bulk percentage change.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {tab === 'group' && (
            <div className="space-y-1.5">
              <Label>Hospital Group</Label>
              <Select
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
              >
                {hospitalGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </Select>
            </div>
          )}

          {tab === 'hospital' && (
            <div className="space-y-1.5">
              <Label>Hospital</Label>
              <Select
                value={selectedHospitalId}
                onChange={(e) => setSelectedHospitalId(e.target.value)}
              >
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.hospital_code})
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Search Medicine</Label>
            <Input
              placeholder="Name or SKU..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {tab !== 'default' && (
            <>
              <div className="space-y-1.5">
                <Label>Effective From (Optional)</Label>
                <Input
                  type="date"
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Effective To (Optional)</Label>
                <Input
                  type="date"
                  value={effectiveTo}
                  onChange={(e) => setEffectiveTo(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <Label>Bulk % Change</Label>
            <div className="flex gap-2">
              <Input
                type="number"
                step="0.5"
                placeholder="e.g. -5 or 5"
                value={bulkPct}
                onChange={(e) => setBulkPct(e.target.value)}
              />
              <Button
                type="button"
                variant="teal"
                disabled={bulkSaving}
                onClick={applyBulkPercentage}
              >
                <Percent className="h-3.5 w-3.5" />
                Apply
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mobile Pricing Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <Card>
            <CardContent className="p-6 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
              <span>Loading pricing...</span>
            </CardContent>
          </Card>
        ) : medicines.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-slate-500">
              No medicines match your search.
            </CardContent>
          </Card>
        ) : (
          medicines.map((med) => {
            const groupFallback = hospGroupFallbackMap.get(med.id)?.selling_price;
            const currentTierPrice =
              tab === 'default'
                ? med.default_selling_price
                : tab === 'group'
                ? groupPriceMap.get(med.id)?.selling_price ?? null
                : hospitalPriceMap.get(med.id)?.selling_price ?? null;

            const effectiveSp =
              draftPrices[med.id] !== undefined && draftPrices[med.id] !== ''
                ? Number(draftPrices[med.id])
                : Number(currentTierPrice ?? groupFallback ?? med.default_selling_price);
            const cp = Number(med.cost_price ?? 0);
            const mrp = med.mrp !== null && med.mrp !== undefined ? Number(med.mrp) : null;
            const lowMargin = canViewCost && !Number.isNaN(effectiveSp) && effectiveSp <= cp;
            const overMrp = mrp !== null && !Number.isNaN(effectiveSp) && effectiveSp > mrp;

            return (
              <Card key={med.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm text-slate-900">{med.name}</div>
                      <div className="text-xs text-slate-500">{med.sku}</div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {lowMargin && <Badge variant="warning">SP ≤ CP</Badge>}
                      {overMrp && <Badge variant="destructive">SP &gt; MRP</Badge>}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-xs">
                    <div>
                      <div className="text-[10px] text-slate-400">Default SP</div>
                      <div className="font-medium text-slate-700">
                        {formatINR(med.default_selling_price)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Current Tier</div>
                      <div className="font-semibold text-emerald-900">
                        {currentTierPrice !== null ? formatINR(currentTierPrice) : 'Inherits'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">MRP</div>
                      <div className="font-medium text-slate-700">{formatINR(med.mrp)}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder={`New ₹ (${currentTierPrice ?? med.default_selling_price})`}
                      value={draftPrices[med.id] ?? ''}
                      onChange={(e) =>
                        setDraftPrices((prev) => ({
                          ...prev,
                          [med.id]: e.target.value,
                        }))
                      }
                      className="flex-1"
                    />
                    <Button
                      disabled={savingId === med.id}
                      onClick={() => saveSinglePrice(med)}
                    >
                      {savingId === med.id ? 'Saving...' : 'Update'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Desktop Pricing Table (>= md) */}
      <Card className="hidden md:block">
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
              <span>Loading pricing table...</span>
            </div>
          ) : medicines.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No medicines match your search.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-medium">Medicine</th>
                  {canViewCost && <th className="px-4 py-3 font-medium text-right">CP</th>}
                  <th className="px-4 py-3 font-medium text-right">Default SP</th>
                  {tab === 'hospital' && (
                    <th className="px-4 py-3 font-medium text-right">Group SP</th>
                  )}
                  <th className="px-4 py-3 font-medium text-right">MRP</th>
                  <th className="px-4 py-3 font-medium text-right">Current Tier</th>
                  <th className="px-4 py-3 font-medium text-right">New Price (₹)</th>
                  <th className="px-4 py-3 font-medium text-right">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {medicines.map((med) => {
                  const groupFallback = hospGroupFallbackMap.get(med.id)?.selling_price;
                  const currentTierPrice =
                    tab === 'default'
                      ? med.default_selling_price
                      : tab === 'group'
                      ? groupPriceMap.get(med.id)?.selling_price ?? null
                      : hospitalPriceMap.get(med.id)?.selling_price ?? null;

                  const effectiveSp =
                    draftPrices[med.id] !== undefined && draftPrices[med.id] !== ''
                      ? Number(draftPrices[med.id])
                      : Number(
                          currentTierPrice ?? groupFallback ?? med.default_selling_price
                        );
                  const cp = Number(med.cost_price ?? 0);
                  const mrp =
                    med.mrp !== null && med.mrp !== undefined ? Number(med.mrp) : null;
                  const lowMargin =
                    canViewCost && !Number.isNaN(effectiveSp) && effectiveSp <= cp;
                  const overMrp =
                    mrp !== null && !Number.isNaN(effectiveSp) && effectiveSp > mrp;

                  return (
                    <tr key={med.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-slate-900">{med.name}</span>
                          {lowMargin && <Badge variant="warning">SP ≤ CP</Badge>}
                          {overMrp && <Badge variant="destructive">SP &gt; MRP</Badge>}
                        </div>
                        <div className="text-xs text-slate-500">{med.sku}</div>
                      </td>
                      {canViewCost && (
                        <td className="px-4 py-3 text-right text-slate-500">
                          {formatINR(med.cost_price)}
                        </td>
                      )}
                      <td className="px-4 py-3 text-right text-slate-600">
                        {formatINR(med.default_selling_price)}
                      </td>
                      {tab === 'hospital' && (
                        <td className="px-4 py-3 text-right text-slate-600">
                          {groupFallback !== undefined ? formatINR(groupFallback) : '—'}
                        </td>
                      )}
                      <td className="px-4 py-3 text-right text-slate-500">
                        {formatINR(med.mrp)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-emerald-900">
                        {currentTierPrice !== null ? formatINR(currentTierPrice) : 'Inherits'}
                      </td>
                      <td className="px-4 py-3 text-right w-36">
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder={String(currentTierPrice ?? med.default_selling_price)}
                          value={draftPrices[med.id] ?? ''}
                          onChange={(e) =>
                            setDraftPrices((prev) => ({
                              ...prev,
                              [med.id]: e.target.value,
                            }))
                          }
                          className="h-8 text-right"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          disabled={savingId === med.id}
                          onClick={() => saveSinglePrice(med)}
                        >
                          {savingId === med.id ? 'Saving...' : 'Update'}
                        </Button>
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
    </div>
  );
}
