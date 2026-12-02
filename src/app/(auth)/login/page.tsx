'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Mail, AlertCircle, ShieldPlus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { SiteFooter } from '@/components/layout/site-footer';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirectTo') || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(authError.message);
        setLoading(false);
        return;
      }

      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to sign in. Check Supabase configuration.'
      );
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md border-slate-200 shadow-sm">
      <CardHeader className="text-center space-y-2 pb-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-900 text-white">
          <ShieldPlus className="h-6 w-6 text-teal-300" />
        </div>
        <CardTitle className="text-xl text-emerald-950">
          Ved Medical Agency
        </CardTitle>
        <CardDescription>
          Bhadohi, Uttar Pradesh – 221409 &middot; Staff &amp; Admin Portal
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="admin@vedmedical.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In to Dashboard'}
          </Button>
        </form>

        {process.env.NEXT_PUBLIC_LOCAL_DEMO === 'true' && (
          <div className="mt-4 rounded-lg border border-teal-200 bg-teal-50/70 p-3 space-y-2">
            <div className="text-xs font-semibold text-emerald-950">
              Quick Demo Sign-In (Local Mode)
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="flex-1 text-xs bg-white"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  const supabase = createClient();
                  await supabase.auth.signInWithPassword({
                    email: 'admin@vedmedical.in',
                    password: 'VedMedical@2026',
                  });
                  router.push(redirectTo);
                  router.refresh();
                }}
              >
                Enter as Owner
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="flex-1 text-xs bg-white"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  const supabase = createClient();
                  await supabase.auth.signInWithPassword({
                    email: 'staff@vedmedical.in',
                    password: 'VedMedical@2026',
                  });
                  router.push(redirectTo);
                  router.refresh();
                }}
              >
                Enter as Staff
              </Button>
            </div>
          </div>
        )}

        <p className="mt-4 text-center text-[11px] text-slate-500">
          Authorized personnel only. Hospital catalogues are accessed directly via
          their assigned QR code link.
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-emerald-50/70 via-white to-teal-50/40">
      <div className="flex-1 flex items-center justify-center p-4">
        <Suspense fallback={<div className="text-sm text-slate-500">Loading...</div>}>
          <LoginForm />
        </Suspense>
      </div>
      <SiteFooter />
    </div>
  );
}
