import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { hasStaffPermission } from '@/lib/utils';
import { MedicineGroupsManager } from '@/components/modules/medicine-groups-manager';

export default async function MedicineGroupsPage() {
  const profile = await getCurrentStaffProfile();
  const supabase = await createClient();
  const canManage = hasStaffPermission(profile, 'can_manage_medicines');

  const [{ data: groups }, { data: meds }] = await Promise.all([
    supabase.from('medicine_groups').select('*').order('name', { ascending: true }),
    supabase.from('medicines').select('medicine_group_id'),
  ]);

  const countMap = new Map<string, number>();
  for (const m of meds ?? []) {
    countMap.set(m.medicine_group_id, (countMap.get(m.medicine_group_id) ?? 0) + 1);
  }

  const enriched = (groups ?? []).map((g) => ({
    ...g,
    medicine_count: countMap.get(g.id) ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Medicine Groups &amp; Categories
        </h1>
        <p className="text-sm text-slate-500">
          Organise medicines into custom categories and optional subcategories.
        </p>
      </div>

      <MedicineGroupsManager initialGroups={enriched} canManage={canManage} />
    </div>
  );
}
