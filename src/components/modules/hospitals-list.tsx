'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Plus, Eye, Archive, RotateCcw, Building2 } from 'lucide-react';
import type { Hospital, HospitalGroup } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

export function HospitalsList({
  initialHospitals,
  groups,
  canManage,
}: {
  initialHospitals: Hospital[];
  groups: HospitalGroup[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [hospitals, setHospitals] = useState<Hospital[]>(initialHospitals);
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return hospitals.filter((h) => {
      if (statusFilter === 'active' && !h.is_active) return false;
      if (statusFilter === 'archived' && h.is_active) return false;
      if (groupFilter !== 'all' && h.hospital_group_id !== groupFilter) return false;
      if (!q) return true;
      return (
        h.name.toLowerCase().includes(q) ||
        h.hospital_code.toLowerCase().includes(q) ||
        (h.city ?? '').toLowerCase().includes(q) ||
        (h.contact_person ?? '').toLowerCase().includes(q)
      );
    });
  }, [hospitals, query, groupFilter, statusFilter]);

  async function toggleArchive(h: Hospital) {
    const supabase = createClient();
    const nextActive = !h.is_active;
    const { error } = await supabase
      .from('hospitals')
      .update({ is_active: nextActive })
      .eq('id', h.id);

    if (!error) {
      setHospitals((prev) =>
        prev.map((item) => (item.id === h.id ? { ...item, is_active: nextActive } : item))
      );
      router.refresh();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-1 sm:flex-wrap">
          <div className="relative col-span-2 sm:flex-1 sm:min-w-48">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search hospital name, code, city, contact..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="w-full sm:w-44"
          >
            <option value="all">All Hospital Groups</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'active' | 'archived' | 'all')}
            className="w-full sm:w-auto"
          >
            <option value="active">Active</option>
            <option value="archived">Archived</option>
            <option value="all">All Status</option>
          </Select>
        </div>

        {canManage && (
          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <Link href="/hospital-groups" className="w-full sm:w-auto">
              <Button variant="outline" className="w-full">
                <Building2 className="h-4 w-4" />
                Groups
              </Button>
            </Link>
            <Link href="/hospitals/add" className="w-full sm:w-auto">
              <Button className="w-full">
                <Plus className="h-4 w-4" />
                Add Hospital
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* Mobile Card List (< md) */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-slate-500">
              No hospitals found.
            </CardContent>
          </Card>
        ) : (
          filtered.map((h) => {
            const catRaw = h.hospital_catalogues;
            const cat = Array.isArray(catRaw) ? catRaw[0] : catRaw;
            return (
              <Card key={h.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/hospitals/${h.id}`}
                        className="font-semibold text-sm text-slate-900 hover:text-teal-700"
                      >
                        {h.name}
                      </Link>
                      <div className="text-xs text-slate-500">
                        {h.hospital_code}
                        {h.city ? ` · ${h.city}` : ''}
                      </div>
                    </div>
                    <Badge variant={cat?.is_active ? 'default' : 'secondary'}>
                      {cat?.is_active ? 'QR Active' : 'Inactive'}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <Badge variant="outline">{h.hospital_groups?.name ?? '—'}</Badge>
                    <span>{h.contact_person || h.phone || ''}</span>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <Link href={`/hospitals/${h.id}`} className="flex-1 sm:flex-none">
                      <Button size="sm" variant="outline" className="w-full">
                        <Eye className="h-3.5 w-3.5" />
                        Profile &amp; Catalogue
                      </Button>
                    </Link>
                    {canManage && (
                      <Button
                        size="sm"
                        variant="ghost"
                        title={h.is_active ? 'Archive' : 'Restore'}
                        onClick={() => toggleArchive(h)}
                      >
                        {h.is_active ? (
                          <Archive className="h-3.5 w-3.5 text-slate-500" />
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
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No hospitals found.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-medium">Hospital / Code</th>
                  <th className="px-4 py-3 font-medium">Group</th>
                  <th className="px-4 py-3 font-medium">Contact</th>
                  <th className="px-4 py-3 font-medium">QR Catalogue</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((h) => {
                  const catRaw = h.hospital_catalogues;
                  const cat = Array.isArray(catRaw) ? catRaw[0] : catRaw;
                  return (
                    <tr key={h.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Link
                          href={`/hospitals/${h.id}`}
                          className="font-semibold text-slate-900 hover:text-teal-700"
                        >
                          {h.name}
                        </Link>
                        <div className="text-xs text-slate-500">
                          {h.hospital_code}
                          {h.city ? ` · ${h.city}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline">
                          {h.hospital_groups?.name ?? '—'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div>{h.contact_person ?? '—'}</div>
                        <div className="text-slate-400">{h.phone ?? ''}</div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={cat?.is_active ? 'default' : 'secondary'}>
                          {cat?.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link href={`/hospitals/${h.id}`}>
                            <Button size="sm" variant="outline">
                              <Eye className="h-3.5 w-3.5" />
                              Profile &amp; Catalogue
                            </Button>
                          </Link>
                          {canManage && (
                            <Button
                              size="sm"
                              variant="ghost"
                              title={h.is_active ? 'Archive' : 'Restore'}
                              onClick={() => toggleArchive(h)}
                            >
                              {h.is_active ? (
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
    </div>
  );
}
