'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Plus, Save } from 'lucide-react';
import type { Hospital, HospitalGroup } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { generatePublicToken } from '@/lib/utils';
import { hospitalSchema } from '@/lib/validations/schemas';
import { Button } from '@/components/ui/button';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function HospitalForm({
  groups: initialGroups,
  hospital,
  canManage,
}: {
  groups: HospitalGroup[];
  hospital?: Hospital;
  canManage: boolean;
}) {
  const router = useRouter();
  const isEdit = Boolean(hospital);

  const [groups, setGroups] = useState<HospitalGroup[]>(initialGroups);
  const [hospitalCode, setHospitalCode] = useState(hospital?.hospital_code ?? '');
  const [name, setName] = useState(hospital?.name ?? '');
  const [groupId, setGroupId] = useState(
    hospital?.hospital_group_id ?? initialGroups[0]?.id ?? '__new__'
  );
  const [newGroupName, setNewGroupName] = useState('');
  const [contactPerson, setContactPerson] = useState(hospital?.contact_person ?? '');
  const [address, setAddress] = useState(hospital?.address ?? '');
  const [city, setCity] = useState(hospital?.city ?? 'Bhadohi');
  const [pinCode, setPinCode] = useState(hospital?.pin_code ?? '221409');
  const [phone, setPhone] = useState(hospital?.phone ?? '');
  const [email, setEmail] = useState(hospital?.email ?? '');
  const [notes, setNotes] = useState(hospital?.notes ?? '');
  const [isActive, setIsActive] = useState(hospital?.is_active ?? true);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canManage) return;
    setError(null);
    setSuccess(null);

    setSaving(true);
    const supabase = createClient();

    try {
      let resolvedGroupId = groupId;

      if (groupId === '__new__' || !resolvedGroupId) {
        const gName = newGroupName.trim();
        if (gName.length < 2) {
          throw new Error('Please enter a Hospital Group name (at least 2 characters).');
        }
        const existing = groups.find(
          (g) => g.name.toLowerCase() === gName.toLowerCase()
        );
        if (existing) {
          resolvedGroupId = existing.id;
        } else {
          const { data: createdGroup, error: gErr } = await supabase
            .from('hospital_groups')
            .insert({ name: gName })
            .select()
            .single();
          if (gErr) throw gErr;
          resolvedGroupId = createdGroup.id;
          setGroups((prev) => [...prev, createdGroup as HospitalGroup]);
          setGroupId(createdGroup.id);
          setNewGroupName('');
        }
      }

      const parsed = hospitalSchema.safeParse({
        hospital_code: hospitalCode.toUpperCase(),
        name,
        hospital_group_id: resolvedGroupId,
        contact_person: contactPerson || null,
        address: address || null,
        city: city || null,
        pin_code: pinCode || null,
        phone: phone || null,
        email: email || null,
        notes: notes || null,
        is_active: isActive,
      });

      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? 'Invalid hospital data.');
      }

      if (isEdit && hospital) {
        const { error: dbErr } = await supabase
          .from('hospitals')
          .update(parsed.data)
          .eq('id', hospital.id);

        if (dbErr) {
          if (dbErr.code === '23505') {
            throw new Error(`Hospital code "${parsed.data.hospital_code}" already exists.`);
          }
          throw dbErr;
        }
        setSuccess('Hospital details updated.');
        router.refresh();
      } else {
        const { data: inserted, error: dbErr } = await supabase
          .from('hospitals')
          .insert(parsed.data)
          .select('id')
          .single();

        if (dbErr) {
          if (dbErr.code === '23505') {
            throw new Error(`Hospital code "${parsed.data.hospital_code}" already exists.`);
          }
          throw dbErr;
        }

        if (inserted && parsed.data.is_active) {
          await supabase.from('hospital_catalogues').insert({
            hospital_id: inserted.id,
            public_token: generatePublicToken(),
            custom_title: `${parsed.data.name} – Approved Rate List`,
            is_active: true,
          });
        }

        router.push(`/hospitals/${inserted.id}`);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save hospital.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Hospital Information</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="h-name">Hospital Name *</Label>
            <Input
              id="h-name"
              required
              disabled={!canManage}
              placeholder="e.g., City Hospital Bhadohi"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="h-code">Unique Hospital Code *</Label>
            <Input
              id="h-code"
              required
              disabled={!canManage}
              placeholder="e.g., CITY001"
              value={hospitalCode}
              onChange={(e) => setHospitalCode(e.target.value.toUpperCase())}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="h-group">Hospital Group *</Label>
              {canManage && groupId !== '__new__' && (
                <button
                  type="button"
                  onClick={() => setGroupId('__new__')}
                  className="inline-flex items-center gap-0.5 text-[11px] font-medium text-teal-700 hover:underline cursor-pointer"
                >
                  <Plus className="h-3 w-3" /> New Group
                </button>
              )}
            </div>
            {groupId === '__new__' ? (
              <div className="flex gap-1.5">
                <Input
                  id="h-group-new"
                  required
                  disabled={!canManage}
                  placeholder="e.g., Private Hospitals"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                />
                {groups.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setGroupId(groups[0].id)}
                  >
                    Select
                  </Button>
                )}
              </div>
            ) : (
              <Select
                id="h-group"
                required
                disabled={!canManage}
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
                <option value="__new__">+ Create New Group</option>
              </Select>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="h-contact">Contact Person</Label>
            <Input
              id="h-contact"
              disabled={!canManage}
              placeholder="e.g., Dr. R. K. Verma"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="h-phone">Phone Number</Label>
            <Input
              id="h-phone"
              disabled={!canManage}
              placeholder="+91 98390 00000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="h-email">Email</Label>
            <Input
              id="h-email"
              type="email"
              disabled={!canManage}
              placeholder="hospital@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5 md:col-span-3">
            <Label htmlFor="h-address">Address</Label>
            <Input
              id="h-address"
              disabled={!canManage}
              placeholder="Street / Road / Landmark"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="h-city">City</Label>
            <Input
              id="h-city"
              disabled={!canManage}
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="h-pin">PIN Code</Label>
            <Input
              id="h-pin"
              disabled={!canManage}
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="h-status">Status</Label>
            <Select
              id="h-status"
              disabled={!canManage}
              value={isActive ? 'active' : 'inactive'}
              onChange={(e) => setIsActive(e.target.value === 'active')}
            >
              <option value="active">Active</option>
              <option value="inactive">Archived / Inactive</option>
            </Select>
          </div>

          <div className="space-y-1.5 md:col-span-3">
            <Label htmlFor="h-notes">Internal Notes (Never shown on public QR)</Label>
            <Textarea
              id="h-notes"
              disabled={!canManage}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {canManage && (
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/hospitals')}
          >
            Back to Hospitals
          </Button>
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Hospital'}
          </Button>
        </div>
      )}
    </form>
  );
}
