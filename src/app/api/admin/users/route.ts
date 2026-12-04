import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentStaffProfile } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const createStaffSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['owner_admin', 'employee']).default('employee'),
});

export async function POST(request: Request) {
  const profile = await getCurrentStaffProfile();
  if (!profile || profile.role !== 'owner_admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid input' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: { full_name: parsed.data.full_name },
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message ?? 'Failed to create user' },
        { status: 400 }
      );
    }

    await admin.from('profiles').upsert(
      {
        id: data.user.id,
        full_name: parsed.data.full_name,
        email: parsed.data.email.toLowerCase(),
        role: parsed.data.role,
        is_active: true,
      },
      { onConflict: 'id' }
    );

    return NextResponse.json({ id: data.user.id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
