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
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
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
            className="w-auto min-w-[160px]"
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
            className="w-auto"
          >
            <option value="active">Active</option>
            <option value="archived">Archived</option>
            <option value="all">All Status</option>
          </Select>
        </div>

        {canManage && (
          <div className="flex items-center gap-2">
            <Link href="/hospital-groups">
              <Button variant="outline">
                <Building2 className="h-4 w-4" />
                Hospital Groups
              </Button>
            </Link>
            <Link href="/hospitals/add">
              <Button>
                <Plus className="h-4 w-4" />
                Add Hospital
              </Button>
            </Link>
          </div>
        )}
      </div>

      <Card>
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
