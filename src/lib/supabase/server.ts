import { cache } from 'react';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import type { Profile } from '@/types/database';
import { createAdminClient } from '@/lib/supabase/admin';

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export async function createClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables.'
    );
  }

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component; proxy handles session refresh.
        }
      },
    },
  }) as unknown as SupabaseClient;
}

export const getCurrentStaffProfile = cache(async (): Promise<Profile | null> => {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  let { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  // Auto-heal missing profile if user was created in Supabase Auth before migration/trigger
  if (!profile && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createAdminClient();
      const { count } = await admin
        .from('profiles')
        .select('*', { count: 'exact', head: true });
      const role = (count ?? 0) === 0 ? 'owner_admin' : 'employee';
      const { data: created } = await admin
        .from('profiles')
        .upsert(
          {
            id: user.id,
            full_name:
              (user.user_metadata?.full_name as string) ||
              (user.email ? user.email.split('@')[0] : 'Staff'),
            email: user.email ?? null,
            role,
            is_active: true,
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();
      profile = created;
    } catch {
      // Ignore if service role key is unavailable or insert fails
    }
  }

  if (!profile || !profile.is_active) return null;
  return profile as Profile;
});
