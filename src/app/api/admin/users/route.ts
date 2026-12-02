import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentStaffProfile, isLocalDemoMode } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { readLocalDb, writeLocalDb } from '@/lib/local-db';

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

    if (isLocalDemoMode()) {
      const db = readLocalDb();
      if (db.profiles.some((p) => (p.email ?? '').toLowerCase() === parsed.data.email.toLowerCase())) {
        return NextResponse.json({ error: 'Email already exists' }, { status: 400 });
      }
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      db.profiles.push({
        id,
        full_name: parsed.data.full_name,
        email: parsed.data.email,
        role: parsed.data.role,
        permissions: {
          can_view_cost_price: parsed.data.role === 'owner_admin',
          can_manage_medicines: true,
          can_manage_stock: true,
          can_manage_hospitals: parsed.data.role === 'owner_admin',
          can_manage_pricing: parsed.data.role === 'owner_admin',
          can_manage_qr: parsed.data.role === 'owner_admin',
          can_import_bulk: parsed.data.role === 'owner_admin',
          can_view_reports: true,
        },
        is_active: true,
        created_at: now,
        updated_at: now,
      });
      writeLocalDb(db);
      return NextResponse.json({ id }, { status: 201 });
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

    if (parsed.data.role === 'owner_admin') {
      await admin
        .from('profiles')
        .update({ role: 'owner_admin' })
        .eq('id', data.user.id);
    }

    return NextResponse.json({ id: data.user.id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
