import { redirect } from 'next/navigation';
import { getCurrentStaffProfile } from '@/lib/supabase/server';
import { AdminShell } from '@/components/layout/admin-shell';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentStaffProfile();

  if (!profile) {
    redirect('/login?error=unauthorized');
  }

  return <AdminShell profile={profile}>{children}</AdminShell>;
}
