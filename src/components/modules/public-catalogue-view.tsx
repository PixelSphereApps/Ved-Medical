'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Clock,
  Building2,
  Printer,
} from 'lucide-react';
import type { PublicCataloguePayload } from '@/types/database';
import { formatDateTime, formatINR } from '@/lib/utils';
import { Input, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SiteFooter } from '@/components/layout/site-footer';

export function PublicCatalogueView({
  data,
}: {
  data: PublicCataloguePayload;
}) {
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const groups = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of data.medicines) {
      map.set(m.group_id, m.group_name);
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [data.medicines]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.medicines.filter((m) => {
      if (groupFilter !== 'all' && m.group_id !== groupFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        (m.generic_name ?? '').toLowerCase().includes(q) ||
        (m.manufacturer ?? '').toLowerCase().includes(q) ||
        (m.strength ?? '').toLowerCase().includes(q)
      );
    });

    list.sort((a, b) =>
      sortOrder === 'asc'
        ? a.name.localeCompare(b.name)
        : b.name.localeCompare(a.name)
    );
    return list;
  }, [data.medicines, query, groupFilter, sortOrder]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-emerald-950 text-white shadow-sm">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/logo-transparent.png"
                alt="Medicine Sphere Logo"
                className="h-10 w-10 rounded-xl object-contain bg-white p-1 shadow-2xs"
              />
              <div>
                <h1 className="text-lg font-bold tracking-tight">
                  Medicine Sphere
                </h1>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => window.print()}
              className="print:hidden border-emerald-700 bg-emerald-900/60 text-white hover:bg-emerald-800 hover:text-white"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Print</span>
            </Button>
          </div>

          <div className="rounded-xl bg-emerald-900/70 border border-emerald-800 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-teal-300">
              <Building2 className="h-3.5 w-3.5" />
              <span>Authorised Hospital Catalogue</span>
            </div>
            <div className="text-base font-semibold text-white">
              {data.hospital.custom_title || data.hospital.name}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-emerald-100">
              <span>{data.hospital.name}</span>
              <span className="inline-flex items-center gap-1 text-teal-200">
                <Clock className="h-3 w-3" />
                Updated: {formatDateTime(data.hospital.updated_at)}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Filters */}
      <div className="sticky top-0 z-20 bg-white border-b border-slate-200 shadow-2xs print:hidden">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search medicine, generic name, company..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="grid grid-cols-3 sm:flex gap-2">
            <Select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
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
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
              className="col-span-1 sm:w-28"
            >
              <option value="asc">A → Z</option>
              <option value="desc">Z → A</option>
            </Select>
          </div>
        </div>
      </div>

      {/* Medicine List */}
      <main className="mx-auto max-w-4xl w-full flex-1 px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        <div className="text-xs text-slate-500">
          Showing {filtered.length} of {data.medicines.length} approved products
        </div>

        {filtered.length === 0 ? (
          <Card>
            <CardContent className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-500">
                No medicines match your search.
              </p>
              {(query || groupFilter !== 'all') && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setQuery('');
                    setGroupFilter('all');
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filtered.map((m) => (
              <Card key={m.id} className="overflow-hidden">
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-slate-900 leading-snug">
                        {m.name}
                      </h2>
                      {m.generic_name && (
                        <p className="text-xs text-slate-600 mt-0.5">
                          {m.generic_name}
                        </p>
                      )}
                    </div>
                    <Badge variant="outline" className="shrink-0 text-[11px]">
                      {m.group_name}
                    </Badge>
                  </div>

                  {(m.strength || m.pack_size || m.manufacturer) && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                      {m.strength && <Badge variant="secondary">{m.strength}</Badge>}
                      {m.pack_size && (
                        <Badge variant="secondary">Pack: {m.pack_size}</Badge>
                      )}
                      {m.manufacturer && (
                        <span className="text-slate-500">
                          &middot; {m.manufacturer}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-baseline justify-between border-t border-slate-100 pt-2.5">
                    <div>
                      <span className="text-[11px] text-slate-500 block">
                        Hospital Rate ({m.unit})
                      </span>
                      <span className="text-lg font-bold text-emerald-900">
                        {formatINR(m.selling_price)}
                      </span>
                    </div>
                    {m.mrp !== null && (
                      <div className="text-right">
                        <span className="text-[11px] text-slate-400 block">MRP</span>
                        <span className="text-xs font-medium text-slate-600">
                          {formatINR(m.mrp)}
                        </span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
