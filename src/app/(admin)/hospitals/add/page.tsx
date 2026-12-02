import { redirect } from 'next/navigation';
import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { hasStaffPermission } from '@/lib/utils';
import { HospitalForm } from '@/components/modules/hospital-form';
import type { HospitalGroup } from '@/types/database';

export default async function AddHospitalPage() {
  const profile = await getCurrentStaffProfile();
  const canManage = hasStaffPermission(profile, 'can_manage_hospitals');
  if (!canManage) redirect('/hospitals');

  const supabase = await createClient();
  const { data: groups } = await supabase
    .from('hospital_groups')
    .select('*')
    .eq('is_active', true)
    .order('name');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Add Hospital</h1>
        <p className="text-sm text-slate-500">
          Register a new hospital and automatically provision its QR catalogue link.
        </p>
      </div>

      <HospitalForm groups={(groups ?? []) as HospitalGroup[]} canManage={canManage} />
    </div>
  );
}
