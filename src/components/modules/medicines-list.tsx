'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Plus, Archive, RotateCcw, Eye } from 'lucide-react';
import type { Medicine, MedicineGroup } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

export function MedicinesList({
  initialMedicines,
  groups,
  canViewCost,
  canManage,
}: {
  initialMedicines: Medicine[];
  groups: MedicineGroup[];
  canViewCost: boolean;
  canManage: boolean;
}) {
  const router = useRouter();
  const [medicines, setMedicines] = useState<Medicine[]>(initialMedicines);
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active');
  const [sortBy, setSortBy] = useState<'name' | 'price_asc' | 'price_desc' | 'stock_asc'>('name');
  const [page, setPage] = useState(1);
  const pageSize = 20;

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
      if (sortBy === 'stock_asc') return Number(a.available_quantity) - Number(b.available_quantity);
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [medicines, query, groupFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  async function toggleArchive(m: Medicine) {
    const supabase = createClient();
    const nextActive = !m.is_active;
    const { error } = await supabase
      .from('medicines')
      .update({ is_active: nextActive })
      .eq('id', m.id);

    if (!error) {
      setMedicines((prev) =>
        prev.map((item) => (item.id === m.id ? { ...item, is_active: nextActive } : item))
      );
      router.refresh();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search name, SKU, generic, manufacturer..."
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
            className="w-auto min-w-[160px]"
          >
            <option value="all">All Groups</option>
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
            <option value="all">All Status</option>
          </Select>
          <Select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="w-auto"
          >
            <option value="name">Sort: Name</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="stock_asc">Stock: Low to High</option>
          </Select>
        </div>

        {canManage && (
          <Link href="/medicines/add">
            <Button>
              <Plus className="h-4 w-4" />
              Add Medicine
            </Button>
          </Link>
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
                  <th className="px-4 py-3 font-medium">Medicine / SKU</th>
                  <th className="px-4 py-3 font-medium">Group</th>
                  {canViewCost && <th className="px-4 py-3 font-medium text-right">Cost</th>}
                  <th className="px-4 py-3 font-medium text-right">Selling Price</th>
                  {canViewCost && <th className="px-4 py-3 font-medium text-right">Margin</th>}
                  <th className="px-4 py-3 font-medium text-right">MRP</th>
                  <th className="px-4 py-3 font-medium text-right">Stock</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((m) => {
                  const cost = Number(m.cost_price ?? 0);
                  const sell = Number(m.default_selling_price ?? 0);
                  const marginPct =
                    sell > 0 ? (((sell - cost) / sell) * 100).toFixed(1) : '0.0';
                  const isLow = Number(m.available_quantity) <= Number(m.minimum_stock);

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Link
                          href={`/medicines/${m.id}`}
                          className="font-semibold text-slate-900 hover:text-teal-700"
                        >
                          {m.name}
                        </Link>
                        <div className="text-xs text-slate-500">
                          {m.sku}
                          {m.manufacturer ? ` · ${m.manufacturer}` : ''}
                          {m.pack_size ? ` · ${m.pack_size}` : ''}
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
                      {canViewCost && (
                        <td className="px-4 py-3 text-right text-xs text-teal-700 font-medium">
                          {marginPct}%
                        </td>
                      )}
                      <td className="px-4 py-3 text-right text-slate-600">
                        {formatINR(m.mrp)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Badge
                          variant={
                            Number(m.available_quantity) <= 0
                              ? 'destructive'
                              : isLow
                              ? 'warning'
                              : 'default'
                          }
                        >
                          {m.available_quantity} {m.stock_unit}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link href={`/medicines/${m.id}`}>
                            <Button size="sm" variant="outline">
                              <Eye className="h-3.5 w-3.5" />
                              View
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
                                <Archive className="h-3.5 w-3.5 text-slate-500" />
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
    </div>
  );
}
