import Link from 'next/link';
import {
  Pill,
  FolderTree,
  Hospital,
  Building2,
  Boxes,
  AlertTriangle,
  QrCode,
  Plus,
  FileSpreadsheet,
  ArrowUpRight,
} from 'lucide-react';
import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { formatDateTime, formatINR, hasStaffPermission } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TopCategoriesChart } from '@/components/modules/dashboard-charts';

export default async function DashboardPage() {
  const profile = await getCurrentStaffProfile();
  const supabase = await createClient();
  const canViewCost = hasStaffPermission(profile, 'can_view_cost_price');

  const [
    { data: medicines },
    { data: medGroups },
    { data: hospitals },
    { count: hospGroupCount },
    { count: activeQrCount },
    { data: recentPriceHistory },
    { data: recentMovements },
  ] = await Promise.all([
    supabase
      .from('medicines')
      .select(
        'id, name, sku, default_selling_price, available_quantity, stock_unit, minimum_stock, is_active, created_at, medicine_groups(id, name)'
      )
      .order('created_at', { ascending: false }),
    supabase.from('medicine_groups').select('id, name, is_active').eq('is_active', true),
    supabase
      .from('hospitals')
      .select('id, name, hospital_code, is_active, hospital_groups(name), hospital_catalogues(is_active, public_token)')
      .order('created_at', { ascending: false }),
    supabase
      .from('hospital_groups')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true),
    supabase
      .from('hospital_catalogues')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true),
    supabase
      .from('medicine_price_history')
      .select('id, price_type, old_price, new_price, changed_at, medicines(name, sku)')
      .order('changed_at', { ascending: false })
      .limit(5),
    supabase
      .from('stock_movements')
      .select('id, movement_type, quantity, quantity_delta, balance_after, created_at, medicines(name, stock_unit)')
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  const allMeds = medicines ?? [];
  const activeMeds = allMeds.filter((m) => m.is_active);
  const lowStockMeds = activeMeds.filter(
    (m) => Number(m.available_quantity) <= Number(m.minimum_stock)
  );
  const totalStockQty = activeMeds.reduce(
    (sum, m) => sum + Number(m.available_quantity || 0),
    0
  );

  // Category distribution
  const catMap = new Map<string, number>();
  for (const m of activeMeds) {
    const g = (m.medicine_groups as unknown as { name: string } | null)?.name || 'Uncategorized';
    catMap.set(g, (catMap.get(g) ?? 0) + 1);
  }
  const topCategories = Array.from(catMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const summaryCards = [
    {
      label: 'Total Medicines',
      value: activeMeds.length,
      icon: Pill,
      color: 'text-emerald-800 bg-emerald-50',
      href: '/medicines',
    },
    {
      label: 'Medicine Groups',
      value: medGroups?.length ?? 0,
      icon: FolderTree,
      color: 'text-teal-800 bg-teal-50',
      href: '/medicine-groups',
    },
    {
      label: 'Total Hospitals',
      value: (hospitals ?? []).filter((h) => h.is_active).length,
      icon: Hospital,
      color: 'text-emerald-800 bg-emerald-50',
      href: '/hospitals',
    },
    {
      label: 'Hospital Groups',
      value: hospGroupCount ?? 0,
      icon: Building2,
      color: 'text-teal-800 bg-teal-50',
      href: '/hospital-groups',
    },
    {
      label: 'Total Stock Qty',
      value: totalStockQty.toLocaleString('en-IN'),
      icon: Boxes,
      color: 'text-slate-800 bg-slate-100',
      href: '/inventory',
    },
    {
      label: 'Low-Stock Alerts',
      value: lowStockMeds.length,
      icon: AlertTriangle,
      color: lowStockMeds.length > 0 ? 'text-amber-800 bg-amber-50' : 'text-slate-700 bg-slate-100',
      href: '/inventory',
    },
    {
      label: 'Active QR Catalogues',
      value: activeQrCount ?? 0,
      icon: QrCode,
      color: 'text-teal-800 bg-teal-50',
      href: '/qr-catalogues',
    },
  ];

  const quickActions = [
    { label: 'Add Medicine', href: '/medicines/add', icon: Plus, perm: 'can_manage_medicines' },
    { label: 'Add Hospital', href: '/hospitals/add', icon: Plus, perm: 'can_manage_hospitals' },
    { label: 'Bulk Import', href: '/bulk-import', icon: FileSpreadsheet, perm: 'can_import_bulk' },
    { label: 'Medicine Group', href: '/medicine-groups', icon: FolderTree, perm: 'can_manage_medicines' },
    { label: 'Hospital Group', href: '/hospital-groups', icon: Building2, perm: 'can_manage_hospitals' },
    { label: 'Generate QR', href: '/qr-catalogues', icon: QrCode, perm: 'can_manage_qr' },
  ].filter((a) => hasStaffPermission(profile, a.perm));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Agency Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Overview of inventory, hospital pricing, and QR catalogues for Ved Medical Agency.
          </p>
        </div>
        {!canViewCost && (
          <Badge variant="secondary">Standard Staff View (Cost Hidden)</Badge>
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
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href}>
              <Card className="h-full hover:border-teal-300 transition-colors">
                <CardContent className="p-4 flex flex-col justify-between gap-3">
                  <div className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${card.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xl font-bold text-slate-900">{card.value}</div>
                    <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                      {card.label}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Medicine Categories */}
        <Card>
          <CardHeader>
            <CardTitle>Top Medicine Categories</CardTitle>
            <CardDescription>Active medicines distributed across groups</CardDescription>
          </CardHeader>
          <CardContent>
            <TopCategoriesChart data={topCategories} />
          </CardContent>
        </Card>

        {/* Low Stock Alerts */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Low-Stock Alerts</CardTitle>
              <CardDescription>Medicines at or below reorder threshold</CardDescription>
            </div>
            <Link
              href="/inventory"
              className="text-xs font-medium text-teal-700 hover:underline inline-flex items-center gap-1"
            >
              Manage <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {lowStockMeds.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                All active medicines are above minimum stock levels.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {lowStockMeds.slice(0, 6).map((m) => (
                  <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/medicines/${m.id}`}
                        className="text-sm font-medium text-slate-900 hover:text-teal-700 truncate block"
                      >
                        {m.name}
                      </Link>
                      <span className="text-[11px] text-slate-500">SKU: {m.sku}</span>
                    </div>
                    <div className="text-right shrink-0">
                      <Badge variant={Number(m.available_quantity) <= 0 ? 'destructive' : 'warning'}>
                        {m.available_quantity} {m.stock_unit}
                      </Badge>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Min: {m.minimum_stock}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recently Added Medicines */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recently Added Medicines</CardTitle>
              <CardDescription>Latest entries in the master catalogue</CardDescription>
            </div>
            <Link href="/medicines" className="text-xs font-medium text-teal-700 hover:underline">
              View All
            </Link>
          </CardHeader>
          <CardContent>
            {allMeds.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No medicines added yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {allMeds.slice(0, 5).map((m) => (
                  <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/medicines/${m.id}`}
                        className="text-sm font-medium text-slate-900 hover:text-teal-700 truncate block"
                      >
                        {m.name}
                      </Link>
                      <span className="text-[11px] text-slate-500">
                        {(m.medicine_groups as unknown as { name: string } | null)?.name ?? '—'} &middot; {m.sku}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-emerald-900 shrink-0">
                      {formatINR(m.default_selling_price)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recently Updated Prices */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recently Updated Prices</CardTitle>
              <CardDescription>Default, group, and hospital-specific revisions</CardDescription>
            </div>
            <Link href="/pricing" className="text-xs font-medium text-teal-700 hover:underline">
              Pricing Matrix
            </Link>
          </CardHeader>
          <CardContent>
            {!recentPriceHistory || recentPriceHistory.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No price changes recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentPriceHistory
                  .filter((p) => canViewCost || p.price_type !== 'cost')
                  .map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {(p.medicines as unknown as { name: string } | null)?.name ?? 'Medicine'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {p.price_type.toUpperCase()} &middot; {formatDateTime(p.changed_at)}
                        </div>
                      </div>
                      <div className="text-right text-xs shrink-0">
                        <span className="text-slate-400 line-through mr-1.5">
                          {p.old_price !== null ? formatINR(p.old_price) : ''}
                        </span>
                        <span className="font-semibold text-emerald-900">
                          {formatINR(p.new_price)}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Stock Movements */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Stock Movements</CardTitle>
            <CardDescription>Latest audited inventory adjustments</CardDescription>
          </CardHeader>
          <CardContent>
            {!recentMovements || recentMovements.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No stock movements recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentMovements.map((mv) => {
                  const med = mv.medicines as unknown as { name: string; stock_unit: string } | null;
                  const isPositive = Number(mv.quantity_delta) >= 0;
                  return (
                    <div key={mv.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {med?.name ?? 'Medicine'}
                        </div>
                        <div className="text-[11px] text-slate-500 capitalize">
                          {mv.movement_type.replace('_', ' ')} &middot; {formatDateTime(mv.created_at)}
                        </div>
                      </div>
                      <Badge variant={isPositive ? 'default' : 'warning'}>
                        {isPositive ? '+' : ''}
                        {mv.quantity_delta} {med?.stock_unit ?? ''}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Hospital-wise Catalogue Overview */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Hospital-Wise Catalogue Overview</CardTitle>
              <CardDescription>QR status and assigned hospital groups</CardDescription>
            </div>
            <Link href="/qr-catalogues" className="text-xs font-medium text-teal-700 hover:underline">
              Manage QR
            </Link>
          </CardHeader>
          <CardContent>
            {!hospitals || hospitals.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No hospitals added yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {hospitals.slice(0, 6).map((h) => {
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
                          {cat?.is_active ? 'QR Active' : 'No Active QR'}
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
