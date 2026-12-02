import Link from 'next/link';
import {
  Pill,
  Hospital,
  QrCode,
  Plus,
  FileSpreadsheet,
  ArrowUpRight,
  IndianRupee,
} from 'lucide-react';
import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { formatINR, hasStaffPermission } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default async function DashboardPage() {
  const profile = await getCurrentStaffProfile();
  const supabase = await createClient();
  const canViewCost = hasStaffPermission(profile, 'can_view_cost_price');

  const medCols = canViewCost
    ? 'id, name, sku, pack_size, cost_price, default_selling_price, mrp, medicine_groups(name)'
    : 'id, name, sku, pack_size, default_selling_price, mrp, medicine_groups(name)';

  const [{ data: medicines }, { data: hospitals }] = await Promise.all([
    supabase
      .from('medicines')
      .select(medCols)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('hospitals')
      .select('id, name, hospital_code, hospital_groups(name), hospital_catalogues(is_active, public_token)')
      .eq('is_active', true)
      .order('name'),
  ]);

  const activeMeds = (medicines ?? []) as unknown as Array<{
    id: string;
    name: string;
    sku: string;
    pack_size: string | null;
    cost_price?: number;
    default_selling_price: number;
    mrp: number | null;
    medicine_groups: { name: string } | null;
  }>;

  const activeHospitals = hospitals ?? [];
  const activeQrCount = activeHospitals.filter((h) => {
    const raw = h.hospital_catalogues;
    const cat = Array.isArray(raw) ? raw[0] : raw;
    return Boolean(cat?.is_active);
  }).length;

  const quickActions = [
    { label: 'Medicines (CP / SP / MRP)', href: '/medicines', icon: Pill, perm: 'can_manage_medicines' },
    { label: 'Add Hospital', href: '/hospitals/add', icon: Plus, perm: 'can_manage_hospitals' },
    { label: 'Hospital Pricing', href: '/pricing', icon: IndianRupee, perm: 'can_manage_pricing' },
    { label: 'QR Catalogues', href: '/qr-catalogues', icon: QrCode, perm: 'can_manage_qr' },
    { label: 'Bulk Import', href: '/bulk-import', icon: FileSpreadsheet, perm: 'can_import_bulk' },
  ].filter((a) => hasStaffPermission(profile, a.perm));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Ved Medical Agency
          </h1>
          <p className="text-sm text-slate-500">
            Medicine prices (CP, SP, MRP) and hospital-wise QR catalogues.
          </p>
        </div>
        {!canViewCost && (
          <Badge variant="secondary">Staff View (CP Hidden)</Badge>
        )}
      </div>

      {/* Quick Actions */}
      {quickActions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                href={action.href}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-medium text-emerald-900 shadow-2xs hover:bg-emerald-50 transition-colors"
              >
                <Icon className="h-3.5 w-3.5 text-teal-600" />
                {action.label}
              </Link>
            );
          })}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link href="/medicines">
          <Card className="hover:border-teal-300 transition-colors">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                <Pill className="h-5 w-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">{activeMeds.length}</div>
                <div className="text-xs font-medium text-slate-500">Active Medicines</div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/hospitals">
          <Card className="hover:border-teal-300 transition-colors">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                <Hospital className="h-5 w-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">{activeHospitals.length}</div>
                <div className="text-xs font-medium text-slate-500">Active Hospitals</div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/qr-catalogues">
          <Card className="hover:border-teal-300 transition-colors">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">{activeQrCount}</div>
                <div className="text-xs font-medium text-slate-500">Active QR Catalogues</div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Medicines (CP / SP / MRP) */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Medicine Prices (CP / SP / MRP)</CardTitle>
              <CardDescription>Latest active products</CardDescription>
            </div>
            <Link href="/medicines" className="text-xs font-medium text-teal-700 hover:underline">
              View All
            </Link>
          </CardHeader>
          <CardContent>
            {activeMeds.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No medicines added yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {activeMeds.slice(0, 8).map((m) => (
                  <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/medicines/${m.id}`}
                        className="text-sm font-medium text-slate-900 hover:text-teal-700 truncate block"
                      >
                        {m.name}
                      </Link>
                      <span className="text-[11px] text-slate-500">
                        {m.medicine_groups?.name ?? '—'}
                        {m.pack_size ? ` · ${m.pack_size}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs shrink-0">
                      {canViewCost && (
                        <div className="text-right">
                          <div className="text-[10px] text-slate-400">CP</div>
                          <div className="font-medium text-slate-600">{formatINR(m.cost_price)}</div>
                        </div>
                      )}
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400">SP</div>
                        <div className="font-semibold text-emerald-900">{formatINR(m.default_selling_price)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400">MRP</div>
                        <div className="font-medium text-slate-600">{formatINR(m.mrp)}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Hospital-wise QR Catalogues */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Hospital-Wise QR Catalogues</CardTitle>
              <CardDescription>Open or manage hospital rate lists</CardDescription>
            </div>
            <Link href="/qr-catalogues" className="text-xs font-medium text-teal-700 hover:underline">
              Manage All
            </Link>
          </CardHeader>
          <CardContent>
            {activeHospitals.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No hospitals added yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {activeHospitals.slice(0, 8).map((h) => {
                  const catRaw = h.hospital_catalogues;
                  const cat = Array.isArray(catRaw) ? catRaw[0] : catRaw;
                  return (
                    <div key={h.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/hospitals/${h.id}`}
                          className="text-sm font-medium text-slate-900 hover:text-teal-700 truncate block"
                        >
                          {h.name}
                        </Link>
                        <div className="text-[11px] text-slate-500">
                          {h.hospital_code} &middot;{' '}
                          {(h.hospital_groups as unknown as { name: string } | null)?.name ?? '—'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={cat?.is_active ? 'default' : 'secondary'}>
                          {cat?.is_active ? 'QR Active' : 'Inactive'}
                        </Badge>
                        {cat?.is_active && cat?.public_token && (
                          <Link
                            href={`/catalogue/${cat.public_token}`}
                            target="_blank"
                            className="text-xs font-medium text-teal-700 hover:underline inline-flex items-center gap-0.5"
                          >
                            Open <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
