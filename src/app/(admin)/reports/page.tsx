import { redirect } from 'next/navigation';
import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { hasStaffPermission } from '@/lib/utils';
import { ReportsManager, type ReportsData } from '@/components/modules/reports-manager';

export default async function ReportsPage() {
  const profile = await getCurrentStaffProfile();
  if (!hasStaffPermission(profile, 'can_view_reports')) {
    redirect('/dashboard');
  }

  const canViewCost = hasStaffPermission(profile, 'can_view_cost_price');
  const supabase = await createClient();

  const medCols = canViewCost
    ? 'sku, name, manufacturer, default_selling_price, mrp, available_quantity, minimum_stock, stock_unit, cost_price, medicine_groups(name)'
    : 'sku, name, manufacturer, default_selling_price, mrp, available_quantity, minimum_stock, stock_unit, medicine_groups(name)';

  const [
    { data: meds },
    { data: movements },
    { data: hospitals },
    { data: hospPrices },
    { data: priceHist },
  ] = await Promise.all([
    supabase.from('medicines').select(medCols).eq('is_active', true).order('name'),
    supabase
      .from('stock_movements')
      .select('movement_type, quantity_delta, balance_after, reference, created_at, medicines(name, sku)')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('hospitals')
      .select('hospital_code, name, city, phone, hospital_groups(name), hospital_catalogues(is_active, public_token)')
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('hospital_medicine_prices')
      .select('selling_price, effective_from, effective_to, hospitals(name, hospital_code), medicines(name, sku)')
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('medicine_price_history')
      .select('price_type, old_price, new_price, changed_at, medicines(name)')
      .order('changed_at', { ascending: false })
      .limit(100),
  ]);

  const data: ReportsData = {
    medicines: (meds ?? []).map((m) => {
      const row = m as unknown as {
        sku: string;
        name: string;
        manufacturer: string | null;
        default_selling_price: number;
        mrp: number | null;
        available_quantity: number;
        minimum_stock: number;
        stock_unit: string;
        cost_price?: number;
        medicine_groups: { name: string } | null;
      };
      return {
        sku: row.sku,
        name: row.name,
        group_name: row.medicine_groups?.name ?? '—',
        manufacturer: row.manufacturer,
        default_selling_price: Number(row.default_selling_price),
        mrp: row.mrp !== null ? Number(row.mrp) : null,
        available_quantity: Number(row.available_quantity),
        minimum_stock: Number(row.minimum_stock),
        stock_unit: row.stock_unit,
        ...(canViewCost ? { cost_price: Number(row.cost_price ?? 0) } : {}),
      };
    }),
    movements: (movements ?? []).map((mv) => ({
      medicine_name: (mv.medicines as unknown as { name: string } | null)?.name ?? '—',
      sku: (mv.medicines as unknown as { sku: string } | null)?.sku ?? '—',
      movement_type: mv.movement_type,
      quantity_delta: Number(mv.quantity_delta),
      balance_after: Number(mv.balance_after),
      reference: mv.reference,
      created_at: mv.created_at,
    })),
    hospitals: (hospitals ?? []).map((h) => {
      const catRaw = h.hospital_catalogues;
      const cat = Array.isArray(catRaw) ? catRaw[0] : catRaw;
      return {
        hospital_code: h.hospital_code,
        name: h.name,
        group_name: (h.hospital_groups as unknown as { name: string } | null)?.name ?? '—',
        city: h.city,
        phone: h.phone,
        qr_active: Boolean(cat?.is_active),
        public_token: cat?.public_token ?? null,
      };
    }),
    hospitalPrices: (hospPrices ?? []).map((hp) => ({
      hospital_name: (hp.hospitals as unknown as { name: string } | null)?.name ?? '—',
      hospital_code:
        (hp.hospitals as unknown as { hospital_code: string } | null)?.hospital_code ?? '—',
      medicine_name: (hp.medicines as unknown as { name: string } | null)?.name ?? '—',
      sku: (hp.medicines as unknown as { sku: string } | null)?.sku ?? '—',
      selling_price: Number(hp.selling_price),
      effective_from: hp.effective_from,
      effective_to: hp.effective_to,
    })),
    priceHistory: (priceHist ?? []).map((ph) => ({
      medicine_name: (ph.medicines as unknown as { name: string } | null)?.name ?? '—',
      price_type: ph.price_type,
      old_price: ph.old_price !== null ? Number(ph.old_price) : null,
      new_price: Number(ph.new_price),
      changed_at: ph.changed_at,
    })),
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reports</h1>
        <p className="text-sm text-slate-500">
          Generate and export medicine, inventory, hospital, and pricing reports.
        </p>
      </div>

      <ReportsManager data={data} canViewCost={canViewCost} />
    </div>
  );
}
