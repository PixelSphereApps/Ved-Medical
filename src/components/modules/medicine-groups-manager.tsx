'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Pencil, Trash2, FolderTree, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { MedicineGroup } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { medicineGroupSchema } from '@/lib/validations/schemas';
import { Button } from '@/components/ui/button';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface GroupWithCount extends MedicineGroup {
  medicine_count: number;
}

export function MedicineGroupsManager({
  initialGroups,
  canManage,
}: {
  initialGroups: GroupWithCount[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [groups, setGroups] = useState<GroupWithCount[]>(initialGroups);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function startEdit(g: GroupWithCount) {
    setEditingId(g.id);
    setName(g.name);
    setDescription(g.description ?? '');
    setParentId(g.parent_group_id ?? '');
    setError(null);
    setSuccess(null);
  }

  function resetForm() {
    setEditingId(null);
    setName('');
    setDescription('');
    setParentId('');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = medicineGroupSchema.safeParse({
      name,
      description: description || null,
      parent_group_id: parentId || null,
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
          .from('medicine_groups')
          .update({
            name: parsed.data.name,
            description: parsed.data.description,
            parent_group_id: parsed.data.parent_group_id || null,
          })
          .eq('id', editingId)
          .select()
          .single();

        if (dbErr) throw dbErr;
        setGroups((prev) =>
          prev.map((g) => (g.id === editingId ? { ...g, ...data } : g))
        );
        setSuccess('Medicine group updated.');
      } else {
        const { data, error: dbErr } = await supabase
          .from('medicine_groups')
          .insert({
            name: parsed.data.name,
            description: parsed.data.description,
            parent_group_id: parsed.data.parent_group_id || null,
          })
          .select()
          .single();

        if (dbErr) throw dbErr;
        setGroups((prev) => [...prev, { ...data, medicine_count: 0 }]);
        setSuccess('Medicine group created.');
      }
      resetForm();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save group.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(g: GroupWithCount) {
    setError(null);
    setSuccess(null);

    if (g.medicine_count > 0) {
      setError(
        `Cannot delete "${g.name}" because ${g.medicine_count} medicine(s) are assigned to it. Reassign them first.`
      );
      return;
    }

    if (!confirm(`Delete medicine group "${g.name}"?`)) return;

    const supabase = createClient();
    const { error: dbErr } = await supabase
      .from('medicine_groups')
      .delete()
      .eq('id', g.id);

    if (dbErr) {
      setError(dbErr.message);
      return;
    }

    setGroups((prev) => prev.filter((item) => item.id !== g.id));
    setSuccess(`Deleted "${g.name}".`);
    router.refresh();
  }

  const groupMap = new Map(groups.map((g) => [g.id, g.name]));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {canManage && (
        <Card className="lg:col-span-1 h-fit">
          <CardHeader>
            <CardTitle>{editingId ? 'Edit Medicine Group' : 'Create Medicine Group'}</CardTitle>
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
                <Label htmlFor="group-name">Group Name *</Label>
                <Input
                  id="group-name"
                  required
                  placeholder="e.g., Antibiotics"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="parent-group">Parent Category (Optional)</Label>
                <Select
                  id="parent-group"
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                >
                  <option value="">None (Top-level group)</option>
                  {groups
                    .filter((g) => g.id !== editingId)
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="group-desc">Description</Label>
                <Textarea
                  id="group-desc"
                  placeholder="Optional category notes..."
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
            <FolderTree className="h-4 w-4 text-teal-600" />
            Medicine Groups ({groups.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {groups.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No medicine groups created yet.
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
                      {g.parent_group_id && (
                        <Badge variant="outline">
                          Sub of {groupMap.get(g.parent_group_id) ?? 'Parent'}
                        </Badge>
                      )}
                      <Badge variant="teal">{g.medicine_count} medicines</Badge>
                    </div>
                    {g.description && (
                      <p className="text-xs text-slate-500 mt-1">{g.description}</p>
                    )}
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => startEdit(g)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => handleDelete(g)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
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
