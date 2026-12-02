import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { hasStaffPermission } from '@/lib/utils';
import { HospitalGroupsManager } from '@/components/modules/hospital-groups-manager';

export default async function HospitalGroupsPage() {
  const profile = await getCurrentStaffProfile();
  const supabase = await createClient();
  const canManage = hasStaffPermission(profile, 'can_manage_hospitals');

  const [{ data: groups }, { data: hospitals }] = await Promise.all([
    supabase.from('hospital_groups').select('*').order('name', { ascending: true }),
    supabase.from('hospitals').select('hospital_group_id'),
  ]);

  const countMap = new Map<string, number>();
  for (const h of hospitals ?? []) {
    countMap.set(h.hospital_group_id, (countMap.get(h.hospital_group_id) ?? 0) + 1);
  }

  const enriched = (groups ?? []).map((g) => ({
    ...g,
    hospital_count: countMap.get(g.id) ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Hospital Groups
        </h1>
        <p className="text-sm text-slate-500">
          Group hospitals to apply shared default pricing rules.
        </p>
      </div>

      <HospitalGroupsManager initialGroups={enriched} canManage={canManage} />
    </div>
  );
}
