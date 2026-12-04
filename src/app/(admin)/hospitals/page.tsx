import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { hasStaffPermission } from '@/lib/utils';
import { HospitalsList } from '@/components/modules/hospitals-list';
import type { Hospital, HospitalGroup } from '@/types/database';

export default async function HospitalsPage() {
  const profile = await getCurrentStaffProfile();
  const supabase = await createClient();
  const canManage = hasStaffPermission(profile, 'can_manage_hospitals');

  const [{ data: hospitals }, { data: groups }] = await Promise.all([
    supabase
      .from('hospitals')
      .select('*, hospital_groups(id, name), hospital_catalogues(id, public_token, is_active)')
      .order('name', { ascending: true }),
    supabase.from('hospital_groups').select('*').eq('is_active', true).order('name'),
  ]);

  return (
    <div className="space-y-6">
      <HospitalsList
        initialHospitals={(hospitals ?? []) as unknown as Hospital[]}
        groups={(groups ?? []) as HospitalGroup[]}
        canManage={canManage}
      />
    </div>
  );
}
