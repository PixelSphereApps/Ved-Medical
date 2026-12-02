'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, Shield, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { Profile, StaffPermissions, UserRole } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const PERM_LABELS: Array<{ key: keyof StaffPermissions; label: string }> = [
  { key: 'can_view_cost_price', label: 'View Cost Price & Margin' },
  { key: 'can_manage_medicines', label: 'Manage Medicines' },
  { key: 'can_manage_stock', label: 'Manage Inventory Stock' },
  { key: 'can_manage_hospitals', label: 'Manage Hospitals' },
  { key: 'can_manage_pricing', label: 'Manage Pricing' },
  { key: 'can_manage_qr', label: 'Manage QR Catalogues' },
  { key: 'can_import_bulk', label: 'Bulk Import' },
  { key: 'can_view_reports', label: 'View Reports' },
];

export function SettingsManager({
  initialProfiles,
  currentUserId,
}: {
  initialProfiles: Profile[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>(initialProfiles);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('employee');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setCreating(true);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: fullName, email, password, role }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Failed to create staff account');

      setFullName('');
      setEmail('');
      setPassword('');
      setSuccess('Staff account created.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating user.');
    } finally {
      setCreating(false);
    }
  }

  async function updateProfile(
    id: string,
    patch: Partial<Pick<Profile, 'role' | 'is_active' | 'permissions'>>
  ) {
    const supabase = createClient();
    const { data, error: dbErr } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', id)
      .select()
      .single();

    if (!dbErr && data) {
      setProfiles((prev) => prev.map((p) => (p.id === id ? (data as Profile) : p)));
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-teal-600" />
            Create Staff / Admin Account
          </CardTitle>
          <CardDescription>
            Requires SUPABASE_SERVICE_ROLE_KEY configured on the server.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateUser} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 items-end">
            <div className="space-y-1.5">
              <Label>Full Name *</Label>
              <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Email *</Label>
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Password (min 8 chars) *</Label>
              <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
                <option value="employee">Employee</option>
                <option value="owner_admin">Owner / Admin</option>
              </Select>
            </div>
            <Button type="submit" disabled={creating}>
              {creating ? 'Creating...' : 'Add User'}
            </Button>
          </form>
          {error && (
            <div className="mt-3 flex items-center gap-2 text-xs text-red-700">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="mt-3 flex items-center gap-2 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              <span>{success}</span>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-teal-600" />
            Staff Roles &amp; Permissions
          </CardTitle>
          <CardDescription>
            Owner/Admin has full access. Employees only access enabled permissions.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 p-0">
          {profiles.map((p) => (
            <div key={p.id} className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-sm text-slate-900">
                    {p.full_name}
                  </span>
                  {p.id === currentUserId && (
                    <Badge variant="teal" className="ml-2">
                      You
                    </Badge>
                  )}
                  <div className="text-xs text-slate-500">{p.email}</div>
                </div>

                <div className="flex items-center gap-2">
                  <Select
                    disabled={p.id === currentUserId}
                    value={p.role}
                    onChange={(e) =>
                      updateProfile(p.id, { role: e.target.value as UserRole })
                    }
                    className="h-8 w-36 text-xs"
                  >
                    <option value="owner_admin">Owner / Admin</option>
                    <option value="employee">Employee</option>
                  </Select>
                  <Button
                    size="sm"
                    variant={p.is_active ? 'outline' : 'secondary'}
                    disabled={p.id === currentUserId}
                    onClick={() => updateProfile(p.id, { is_active: !p.is_active })}
                  >
                    {p.is_active ? 'Active' : 'Disabled'}
                  </Button>
                </div>
              </div>

              {p.role === 'employee' && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {PERM_LABELS.map((perm) => {
                    const enabled = Boolean(p.permissions?.[perm.key]);
                    return (
                      <button
                        key={perm.key}
                        type="button"
                        onClick={() =>
                          updateProfile(p.id, {
                            permissions: {
                              ...p.permissions,
                              [perm.key]: !enabled,
                            },
                          })
                        }
                        className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                          enabled
                            ? 'bg-emerald-900 text-white border-emerald-900'
                            : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {perm.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
