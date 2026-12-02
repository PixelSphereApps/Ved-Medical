import {
  readLocalDb,
  writeLocalDb,
  executeLocalRpc,
  type LocalDbState,
} from './local-db';

type TableName = keyof LocalDbState;

interface FilterOp {
  col: string;
  val: unknown;
}

function enrichRow(
  db: LocalDbState,
  table: TableName,
  row: Record<string, unknown>,
  selectExpr?: string
): Record<string, unknown> {
  if (!selectExpr || selectExpr === '*') return { ...row };
  const out: Record<string, unknown> = { ...row };

  if (table === 'medicines' && selectExpr.includes('medicine_groups')) {
    const mg = db.medicine_groups.find((g) => g.id === row.medicine_group_id);
    out.medicine_groups = mg ? { id: mg.id, name: mg.name } : null;
  }
  if (table === 'hospitals') {
    if (selectExpr.includes('hospital_groups')) {
      const hg = db.hospital_groups.find((g) => g.id === row.hospital_group_id);
      out.hospital_groups = hg ? { id: hg.id, name: hg.name } : null;
    }
    if (selectExpr.includes('hospital_catalogues')) {
      const cats = db.hospital_catalogues.filter((c) => c.hospital_id === row.id);
      out.hospital_catalogues = cats;
    }
  }
  if (table === 'stock_movements') {
    if (selectExpr.includes('medicines')) {
      const m = db.medicines.find((item) => item.id === row.medicine_id);
      out.medicines = m
        ? { id: m.id, name: m.name, sku: m.sku, stock_unit: m.stock_unit }
        : null;
    }
    if (selectExpr.includes('profiles')) {
      const p = db.profiles.find((item) => item.id === row.created_by);
      out.profiles = p ? { full_name: p.full_name } : null;
    }
  }
  if (table === 'medicine_price_history') {
    if (selectExpr.includes('medicines')) {
      const m = db.medicines.find((item) => item.id === row.medicine_id);
      out.medicines = m ? { name: m.name, sku: m.sku } : null;
    }
    if (selectExpr.includes('hospitals')) {
      const h = db.hospitals.find((item) => item.id === row.hospital_id);
      out.hospitals = h ? { name: h.name, hospital_code: h.hospital_code } : null;
    }
    if (selectExpr.includes('hospital_groups')) {
      const g = db.hospital_groups.find((item) => item.id === row.hospital_group_id);
      out.hospital_groups = g ? { name: g.name } : null;
    }
    if (selectExpr.includes('profiles')) {
      const p = db.profiles.find((item) => item.id === row.changed_by);
      out.profiles = p ? { full_name: p.full_name } : null;
    }
  }
  if (table === 'hospital_medicine_prices') {
    if (selectExpr.includes('hospitals')) {
      const h = db.hospitals.find((item) => item.id === row.hospital_id);
      out.hospitals = h ? { name: h.name, hospital_code: h.hospital_code } : null;
    }
    if (selectExpr.includes('medicines')) {
      const m = db.medicines.find((item) => item.id === row.medicine_id);
      out.medicines = m ? { name: m.name, sku: m.sku } : null;
    }
  }

  return out;
}

export interface LocalQueryPayload {
  table: TableName;
  op: 'select' | 'insert' | 'update' | 'upsert' | 'delete';
  selectExpr?: string;
  filters: FilterOp[];
  orderCol?: string;
  orderAsc?: boolean;
  limitNum?: number;
  headOnly?: boolean;
  singleMode?: 'single' | 'maybeSingle';
  body?: Record<string, unknown> | Record<string, unknown>[];
  onConflict?: string;
}

export function executeLocalQuery(payload: LocalQueryPayload): {
  data: unknown;
  count?: number;
  error: { message: string; code?: string } | null;
} {
  const db = readLocalDb();
  const list = db[payload.table] as unknown as Record<string, unknown>[];

  const matches = (row: Record<string, unknown>) =>
    payload.filters.every((f) => row[f.col] === f.val);

  if (payload.op === 'select') {
    let rows = list.filter(matches);
    const totalCount = rows.length;
    if (payload.headOnly) {
      return { data: null, count: totalCount, error: null };
    }
    if (payload.orderCol) {
      const col = payload.orderCol;
      const asc = payload.orderAsc !== false;
      rows = [...rows].sort((a, b) => {
        const av = a[col] ?? '';
        const bv = b[col] ?? '';
        if (av < bv) return asc ? -1 : 1;
        if (av > bv) return asc ? 1 : -1;
        return 0;
      });
    }
    if (payload.limitNum !== undefined) {
      rows = rows.slice(0, payload.limitNum);
    }
    const enriched = rows.map((r) =>
      enrichRow(db, payload.table, r, payload.selectExpr)
    );
    if (payload.singleMode === 'single') {
      if (enriched.length === 0) {
        return { data: null, error: { message: 'Row not found' } };
      }
      return { data: enriched[0], error: null };
    }
    if (payload.singleMode === 'maybeSingle') {
      return { data: enriched[0] ?? null, error: null };
    }
    return { data: enriched, count: totalCount, error: null };
  }

  if (payload.op === 'insert') {
    const items = Array.isArray(payload.body) ? payload.body : [payload.body!];
    const now = new Date().toISOString();
    const inserted: Record<string, unknown>[] = [];

    for (const item of items) {
      // Basic uniqueness checks for SKU / hospital_code / name
      if (payload.table === 'medicines' && item.sku) {
        if (list.some((r) => String(r.sku).toUpperCase() === String(item.sku).toUpperCase())) {
          return { data: null, error: { message: 'Duplicate SKU', code: '23505' } };
        }
      }
      if (payload.table === 'hospitals' && item.hospital_code) {
        if (
          list.some(
            (r) =>
              String(r.hospital_code).toUpperCase() ===
              String(item.hospital_code).toUpperCase()
          )
        ) {
          return { data: null, error: { message: 'Duplicate hospital code', code: '23505' } };
        }
      }

      const row: Record<string, unknown> = {
        id: crypto.randomUUID(),
        is_active: true,
        available_quantity: 0,
        created_at: now,
        updated_at: now,
        ...item,
      };
      list.push(row);
      inserted.push(enrichRow(db, payload.table, row, payload.selectExpr));
    }

    writeLocalDb(db);
    if (payload.singleMode === 'single' || payload.singleMode === 'maybeSingle') {
      return { data: inserted[0] ?? null, error: null };
    }
    return { data: inserted, error: null };
  }

  if (payload.op === 'update') {
    const patch = (payload.body ?? {}) as Record<string, unknown>;
    const now = new Date().toISOString();
    const updated: Record<string, unknown>[] = [];

    for (let i = 0; i < list.length; i++) {
      if (matches(list[i])) {
        list[i] = { ...list[i], ...patch, updated_at: now };
        updated.push(enrichRow(db, payload.table, list[i], payload.selectExpr));
      }
    }

    writeLocalDb(db);
    if (payload.singleMode === 'single' || payload.singleMode === 'maybeSingle') {
      return { data: updated[0] ?? null, error: null };
    }
    return { data: updated, error: null };
  }

  if (payload.op === 'upsert') {
    const item = (payload.body ?? {}) as Record<string, unknown>;
    const keys = (payload.onConflict ?? 'id').split(',').map((k) => k.trim());
    const idx = list.findIndex((r) => keys.every((k) => r[k] === item[k]));
    const now = new Date().toISOString();
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...item, updated_at: now };
    } else {
      list.push({ id: crypto.randomUUID(), created_at: now, updated_at: now, ...item });
    }
    writeLocalDb(db);
    return { data: item, error: null };
  }

  if (payload.op === 'delete') {
    const remaining = list.filter((r) => !matches(r));
    (db[payload.table] as unknown) = remaining;
    writeLocalDb(db);
    return { data: null, error: null };
  }

  return { data: null, error: { message: 'Unsupported operation' } };
}

export function createLocalClient(currentUserId: string | null) {
  function makeBuilder(table: TableName) {
    const state: LocalQueryPayload = {
      table,
      op: 'select',
      filters: [],
    };

    const builder = {
      select(expr?: string, opts?: { count?: string; head?: boolean }) {
        state.selectExpr = expr;
        if (opts?.head) state.headOnly = true;
        return builder;
      },
      insert(body: Record<string, unknown> | Record<string, unknown>[]) {
        state.op = 'insert';
        state.body = body;
        return builder;
      },
      update(body: Record<string, unknown>) {
        state.op = 'update';
        state.body = body;
        return builder;
      },
      upsert(body: Record<string, unknown>, opts?: { onConflict?: string }) {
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
        state.filters.push({ col, val });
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
        return Promise.resolve(executeLocalQuery(state));
      },
      maybeSingle() {
        state.singleMode = 'maybeSingle';
        return Promise.resolve(executeLocalQuery(state));
      },
      then<TResult1 = ReturnType<typeof executeLocalQuery>>(
        onfulfilled?: ((value: ReturnType<typeof executeLocalQuery>) => TResult1 | PromiseLike<TResult1>) | null
      ) {
        return Promise.resolve(executeLocalQuery(state)).then(onfulfilled);
      },
    };

    return builder;
  }

  return {
    from: (table: TableName) => makeBuilder(table),
    rpc: (fnName: string, args: Record<string, unknown> = {}) =>
      Promise.resolve(executeLocalRpc(fnName, args, currentUserId)),
    auth: {
      getUser: async () => {
        if (!currentUserId) return { data: { user: null }, error: null };
        const db = readLocalDb();
        const p = db.profiles.find((u) => u.id === currentUserId);
        return {
          data: {
            user: p ? { id: p.id, email: p.email } : null,
          },
          error: null,
        };
      },
    },
  };
}
