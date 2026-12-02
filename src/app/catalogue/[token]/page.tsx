import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { ShieldAlert, ShieldPlus } from 'lucide-react';
import { checkRateLimit } from '@/lib/rate-limit';
import { executeLocalRpc } from '@/lib/local-db';
import { PublicCatalogueView } from '@/components/modules/public-catalogue-view';
import type { PublicCataloguePayload } from '@/types/database';

async function fetchPublicCatalogue(token: string): Promise<PublicCataloguePayload | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if ((!url || !anonKey) && process.env.LOCAL_DEMO_MODE === 'true') {
    const res = executeLocalRpc('get_public_catalogue', { p_token: token });
    return (res.data as PublicCataloguePayload) ?? null;
  }

  if (!url || !anonKey) return null;

  const supabase = createSupabaseClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await supabase.rpc('get_public_catalogue', { p_token: token });
  return (data as PublicCataloguePayload) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const payload = await fetchPublicCatalogue(token);
  const title = payload
    ? payload.hospital.custom_title || `${payload.hospital.name} – Approved Rate List`
    : 'Hospital Medicine Catalogue';
  const description = payload
    ? `View the latest approved medicine rates and stock availability for ${payload.hospital.name} from Ved Medical Agency, Bhadohi (221409).`
    : 'Authorised hospital medicine catalogue by Ved Medical Agency, Bhadohi (221409).';

  return {
    title,
    description,
    openGraph: {
      title: `${title} | Ved Medical Agency`,
      description,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Ved Medical Agency`,
      description,
    },
  };
}

export default async function PublicCataloguePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const hdrs = await headers();
  const ip =
    hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    hdrs.get('x-real-ip') ||
    'unknown';

  if (!checkRateLimit(`cat:${ip}`, 90, 60_000)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md rounded-xl border border-amber-200 bg-white p-6 text-center space-y-2">
          <ShieldAlert className="h-8 w-8 text-amber-600 mx-auto" />
          <h1 className="text-base font-semibold text-slate-900">Too Many Requests</h1>
          <p className="text-xs text-slate-500">
            Please wait a moment before refreshing the catalogue.
          </p>
        </div>
      </div>
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let data: unknown = null;
  let error: unknown = null;

  if ((!url || !anonKey) && process.env.LOCAL_DEMO_MODE === 'true') {
    const res = executeLocalRpc('get_public_catalogue', { p_token: token });
    data = res.data;
    error = res.error;
  } else if (!url || !anonKey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
          Catalogue service is not configured yet.
        </div>
      </div>
    );
  } else {
    const supabase = createSupabaseClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const res = await supabase.rpc('get_public_catalogue', {
      p_token: token,
    });
    data = res.data;
    error = res.error;
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3 shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-900 text-white">
            <ShieldPlus className="h-6 w-6 text-teal-300" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">
            Catalogue Unavailable
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            This QR catalogue link is invalid, expired, or has been revoked by Ved Medical Agency. Please contact the agency for an updated link.
          </p>
          <div className="pt-2 text-[11px] font-medium text-teal-700">
            Ved Medical Agency &middot; Bhadohi, UP – 221409
          </div>
        </div>
      </div>
    );
  }

  return <PublicCatalogueView data={data as PublicCataloguePayload} />;
}
