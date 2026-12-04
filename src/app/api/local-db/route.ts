import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { executeLocalQuery, type LocalQueryPayload } from '@/lib/local-query';
import { executeLocalRpc, readLocalDb } from '@/lib/local-db';

export const LOCAL_SESSION_COOKIE = 'vma_local_session';

function isLocalDemoActive(): boolean {
  return (
    process.env.LOCAL_DEMO_MODE === 'true' &&
    (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

export async function POST(request: Request) {
  if (!isLocalDemoActive()) {
    return NextResponse.json({ error: 'Local demo mode disabled' }, { status: 404 });
  }

  const body = await request.json();

  if (body.type === 'login') {
    const email = String(body.email ?? '').trim().toLowerCase();
    const db = readLocalDb();
    const profile = db.profiles.find(
      (p) => (p.email ?? '').toLowerCase() === email && p.is_active
    );
    if (!profile) {
      return NextResponse.json(
        { error: 'Invalid credentials. Try admin@medicinesphere.app or staff@medicinesphere.app' },
        { status: 401 }
      );
    }
    const res = NextResponse.json({ user: { id: profile.id, email: profile.email } });
    res.cookies.set(LOCAL_SESSION_COOKIE, profile.id, {
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
    });
    return res;
  }

  if (body.type === 'logout') {
    const res = NextResponse.json({ ok: true });
    res.cookies.delete(LOCAL_SESSION_COOKIE);
    return res;
  }

  const cookieStore = await cookies();
  const userId = cookieStore.get(LOCAL_SESSION_COOKIE)?.value ?? null;

  if (body.type === 'getUser') {
    if (!userId) return NextResponse.json({ data: { user: null }, error: null });
    const db = readLocalDb();
    const p = db.profiles.find((u) => u.id === userId);
    return NextResponse.json({
      data: { user: p ? { id: p.id, email: p.email } : null },
      error: null,
    });
  }

  if (!userId) {
    return NextResponse.json({ data: null, error: { message: 'Unauthorized' } }, { status: 401 });
  }

  if (body.type === 'rpc') {
    return NextResponse.json(executeLocalRpc(body.fnName, body.args ?? {}, userId));
  }

  if (body.type === 'query') {
    return NextResponse.json(executeLocalQuery(body.payload as LocalQueryPayload));
  }

  return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
}
