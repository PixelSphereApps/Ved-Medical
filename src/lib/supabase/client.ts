import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

function createLocalBrowserClient() {
  async function callApi(payload: Record<string, unknown>) {
    const res = await fetch('/api/local-db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  }

  function makeBuilder(table: string) {
    const state: Record<string, unknown> = {
      table,
      op: 'select',
      filters: [] as Array<{ col: string; val: unknown }>,
    };

    const builder = {
      select(expr?: string, opts?: { count?: string; head?: boolean }) {
        state.selectExpr = expr;
        if (opts?.head) state.headOnly = true;
        return builder;
      },
      insert(body: unknown) {
        state.op = 'insert';
        state.body = body;
        return builder;
      },
      update(body: unknown) {
        state.op = 'update';
        state.body = body;
        return builder;
      },
      upsert(body: unknown, opts?: { onConflict?: string }) {
        state.op = 'upsert';
        state.body = body;
        state.onConflict = opts?.onConflict;
        return builder;
      },
      delete() {
        state.op = 'delete';
        return builder;
      },
      eq(col: string, val: unknown) {
        (state.filters as Array<{ col: string; val: unknown }>).push({ col, val });
        return builder;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        state.orderCol = col;
        state.orderAsc = opts?.ascending !== false;
        return builder;
      },
      limit(n: number) {
        state.limitNum = n;
        return builder;
      },
      single() {
        state.singleMode = 'single';
        return callApi({ type: 'query', payload: state });
      },
      maybeSingle() {
        state.singleMode = 'maybeSingle';
        return callApi({ type: 'query', payload: state });
      },
      then<TResult1 = unknown>(
        onfulfilled?: ((value: unknown) => TResult1 | PromiseLike<TResult1>) | null
      ) {
        return callApi({ type: 'query', payload: state }).then(onfulfilled);
      },
    };
    return builder;
  }

  return {
    from: (table: string) => makeBuilder(table),
    rpc: (fnName: string, args: Record<string, unknown> = {}) =>
      callApi({ type: 'rpc', fnName, args }),
    auth: {
      signInWithPassword: async ({ email }: { email: string; password: string }) => {
        const res = await callApi({ type: 'login', email });
        if (res.error) return { data: null, error: { message: res.error } };
        return { data: { user: res.user }, error: null };
      },
      signOut: async () => {
        await callApi({ type: 'logout' });
        return { error: null };
      },
      getUser: () => callApi({ type: 'getUser' }),
    },
  };
}

export function createClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if ((!url || !key) && process.env.NEXT_PUBLIC_LOCAL_DEMO === 'true') {
    return createLocalBrowserClient() as unknown as SupabaseClient;
  }

  if (!url || !key) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables.'
    );
  }

  return createBrowserClient(url, key);
}
