'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Pencil, Archive, RotateCcw, Building2, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { HospitalGroup } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { hospitalGroupSchema } from '@/lib/validations/schemas';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface HospitalGroupWithCount extends HospitalGroup {
  hospital_count: number;
}

export function HospitalGroupsManager({
  initialGroups,
  canManage,
}: {
  initialGroups: HospitalGroupWithCount[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [groups, setGroups] = useState<HospitalGroupWithCount[]>(initialGroups);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function startEdit(g: HospitalGroupWithCount) {
    setEditingId(g.id);
    setName(g.name);
    setDescription(g.description ?? '');
    setError(null);
    setSuccess(null);
  }

  function resetForm() {
    setEditingId(null);
    setName('');
    setDescription('');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = hospitalGroupSchema.safeParse({
      name,
      description: description || null,
      is_active: true,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid input');
      return;
    }

    setSaving(true);
    const supabase = createClient();

    try {
      if (editingId) {
        const { data, error: dbErr } = await supabase
          .from('hospital_groups')
          .update({ name: parsed.data.name, description: parsed.data.description })
          .eq('id', editingId)
          .select()
          .single();

        if (dbErr) throw dbErr;
        setGroups((prev) =>
          prev.map((g) => (g.id === editingId ? { ...g, ...data } : g))
        );
        setSuccess('Hospital group updated.');
      } else {
        const { data, error: dbErr } = await supabase
          .from('hospital_groups')
          .insert({ name: parsed.data.name, description: parsed.data.description })
          .select()
          .single();

        if (dbErr) throw dbErr;
        setGroups((prev) => [...prev, { ...data, hospital_count: 0 }]);
        setSuccess('Hospital group created.');
      }
      resetForm();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save group.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleArchive(g: HospitalGroupWithCount) {
    const supabase = createClient();
    const nextActive = !g.is_active;
    const { error: dbErr } = await supabase
      .from('hospital_groups')
      .update({ is_active: nextActive })
      .eq('id', g.id);

    if (dbErr) {
      setError(dbErr.message);
      return;
    }
    setGroups((prev) =>
      prev.map((item) => (item.id === g.id ? { ...item, is_active: nextActive } : item))
    );
    router.refresh();
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {canManage && (
        <Card className="lg:col-span-1 h-fit">
          <CardHeader>
            <CardTitle>{editingId ? 'Edit Hospital Group' : 'Create Hospital Group'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              {success && (
                <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{success}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="hg-name">Group Name *</Label>
                <Input
                  id="hg-name"
                  required
                  placeholder="e.g., Private Hospitals"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="hg-desc">Description</Label>
                <Textarea
                  id="hg-desc"
                  placeholder="Optional pricing tier notes..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={saving} className="flex-1">
                  <Plus className="h-4 w-4" />
                  {saving ? 'Saving...' : editingId ? 'Update Group' : 'Create Group'}
                </Button>
                {editingId && (
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className={canManage ? 'lg:col-span-2' : 'lg:col-span-3'}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-teal-600" />
            Hospital Groups ({groups.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {groups.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No hospital groups created yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {groups.map((g) => (
                <div
                  key={g.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-slate-900">
                        {g.name}
                      </span>
                      <Badge variant="teal">{g.hospital_count} hospitals</Badge>
                      {!g.is_active && <Badge variant="secondary">Archived</Badge>}
                    </div>
                    {g.description && (
                      <p className="text-xs text-slate-500 mt-1">{g.description}</p>
                    )}
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button size="sm" variant="outline" onClick={() => startEdit(g)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        title={g.is_active ? 'Archive' : 'Restore'}
                        onClick={() => toggleArchive(g)}
                      >
                        {g.is_active ? (
                          <Archive className="h-3.5 w-3.5 text-slate-500" />
                        ) : (
                          <RotateCcw className="h-3.5 w-3.5 text-teal-700" />
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
