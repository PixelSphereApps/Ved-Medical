import { redirect } from 'next/navigation';
import { createClient, getCurrentStaffProfile } from '@/lib/supabase/server';
import { SettingsManager } from '@/components/modules/settings-manager';
import type { Profile } from '@/types/database';

export default async function SettingsPage() {
  const profile = await getCurrentStaffProfile();
  if (!profile || profile.role !== 'owner_admin') {
    redirect('/dashboard');
  }

  const supabase = await createClient();
  const { data: profiles } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Settings &amp; Access Control
        </h1>
        <p className="text-sm text-slate-500">
          Manage staff accounts, roles, and granular feature permissions.
        </p>
      </div>

      <SettingsManager
        initialProfiles={(profiles ?? []) as Profile[]}
        currentUserId={profile.id}
      />
    </div>
  );
}
