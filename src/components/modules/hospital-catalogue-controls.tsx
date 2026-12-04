'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ExternalLink, RefreshCw, ShieldAlert, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import type { AvailabilityStatus, HospitalCatalogue } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { formatINR, generatePublicToken } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export interface HospitalCatalogueMedicineRow {
  medicine_id: string;
  name: string;
  sku: string;
  group_name: string;
  resolved_price: number;
  price_source: 'hospital' | 'group' | 'default';
  mrp: number | null;
  is_visible: boolean;
  availability_status: AvailabilityStatus;
}

export function HospitalCatalogueControls({
  hospitalId,
  hospitalName,
  initialCatalogue,
  initialItems,
  canManageQr,
}: {
  hospitalId: string;
  hospitalName: string;
  initialCatalogue: HospitalCatalogue | null;
  initialItems: HospitalCatalogueMedicineRow[];
  canManageQr: boolean;
}) {
  const router = useRouter();
  const [catalogue, setCatalogue] = useState<HospitalCatalogue | null>(initialCatalogue);
  const [customTitle, setCustomTitle] = useState(
    initialCatalogue?.custom_title ?? `${hospitalName} – Approved Rate List`
  );
  const [items, setItems] = useState<HospitalCatalogueMedicineRow[]>(initialItems);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function ensureCatalogue(activate: boolean) {
    setSaving(true);
    setMessage(null);
    const supabase = createClient();

    if (catalogue) {
      const { data, error } = await supabase
        .from('hospital_catalogues')
        .update({ is_active: activate, custom_title: customTitle.trim() || null })
        .eq('id', catalogue.id)
        .select()
        .single();
      if (!error && data) {
        setCatalogue(data);
        setMessage(activate ? 'Catalogue activated.' : 'Catalogue deactivated (QR revoked).');
      }
    } else {
      const { data, error } = await supabase
        .from('hospital_catalogues')
        .insert({
          hospital_id: hospitalId,
          public_token: generatePublicToken(),
          custom_title: customTitle.trim() || null,
          is_active: activate,
        })
        .select()
        .single();
      if (!error && data) {
        setCatalogue(data);
        setMessage('QR catalogue generated and activated.');
      }
    }

    setSaving(false);
    router.refresh();
  }

  async function regenerateToken() {
    if (!catalogue) return;
    if (
      !confirm(
        'Regenerating the QR token will immediately invalidate the previous QR link. Continue?'
      )
    ) {
      return;
    }
    setSaving(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from('hospital_catalogues')
      .update({ public_token: generatePublicToken(), is_active: true })
      .eq('id', catalogue.id)
      .select()
      .single();

    if (!error && data) {
      setCatalogue(data);
      setMessage('New QR token generated. Old QR code is now revoked.');
    }
    setSaving(false);
    router.refresh();
  }

  async function updateMedicineControl(
    medicineId: string,
    patch: { is_visible?: boolean; availability_status?: AvailabilityStatus }
  ) {
    const current = items.find((i) => i.medicine_id === medicineId);
    if (!current) return;

    const nextVisible = patch.is_visible ?? current.is_visible;
    const nextAvail = patch.availability_status ?? current.availability_status;

    setItems((prev) =>
      prev.map((item) =>
        item.medicine_id === medicineId
          ? { ...item, is_visible: nextVisible, availability_status: nextAvail }
          : item
      )
    );

    const supabase = createClient();
    await supabase.from('catalogue_medicines').upsert(
      {
        hospital_id: hospitalId,
        medicine_id: medicineId,
        is_visible: nextVisible,
        availability_status: nextAvail,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'hospital_id,medicine_id' }
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 space-y-0">
          <div className="space-y-1">
            <CardTitle>QR Catalogue Settings</CardTitle>
            <CardDescription>
              Control public access, custom title, and QR link status.
            </CardDescription>
          </div>
          <Badge variant={catalogue?.is_active ? 'default' : 'secondary'}>
            {catalogue?.is_active ? 'Catalogue Active' : 'Catalogue Inactive'}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          {message && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cat-title">Custom Catalogue Title</Label>
              <Input
                id="cat-title"
                disabled={!canManageQr}
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Public Catalogue Path</Label>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={catalogue ? `/catalogue/${catalogue.public_token}` : 'Not generated yet'}
                  className="font-mono text-xs bg-slate-50"
                />
                {catalogue?.is_active && (
                  <Link href={`/catalogue/${catalogue.public_token}`} target="_blank">
                    <Button type="button" size="sm" variant="outline">
                      <ExternalLink className="h-3.5 w-3.5" />
                      Preview
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>

          {canManageQr && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={saving}
                onClick={() => ensureCatalogue(true)}
              >
                {catalogue ? 'Save & Activate Catalogue' : 'Generate & Activate QR'}
              </Button>
              {catalogue?.is_active && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={() => ensureCatalogue(false)}
                >
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  Revoke / Deactivate
                </Button>
              )}
              {catalogue && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={regenerateToken}
                >
                  <RefreshCw className="h-4 w-4" />
                  Regenerate QR Token
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Assigned Medicine Catalogue &amp; Customised Prices</CardTitle>
          <CardDescription>
            Resolved using Individual Hospital Price &gt; Hospital Group Price &gt; Default Price.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-medium">Medicine</th>
                <th className="px-4 py-3 font-medium">Group</th>
                <th className="px-4 py-3 font-medium text-right">Hospital Price</th>
                <th className="px-4 py-3 font-medium">Rule</th>
                <th className="px-4 py-3 font-medium">Visibility</th>
                <th className="px-4 py-3 font-medium">Availability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.medicine_id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{item.name}</div>
                    <div className="text-xs text-slate-500">{item.sku}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{item.group_name}</td>
                  <td className="px-4 py-3 text-right font-semibold text-emerald-900">
                    {formatINR(item.resolved_price)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        item.price_source === 'hospital'
                          ? 'default'
                          : item.price_source === 'group'
                          ? 'teal'
                          : 'secondary'
                      }
                    >
                      {item.price_source}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Button
                      type="button"
                      size="sm"
                      variant={item.is_visible ? 'outline' : 'ghost'}
                      disabled={!canManageQr}
                      onClick={() =>
                        updateMedicineControl(item.medicine_id, {
                          is_visible: !item.is_visible,
                        })
                      }
                    >
                      {item.is_visible ? (
                        <>
                          <Eye className="h-3.5 w-3.5 text-teal-700" /> Visible
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5 text-slate-400" /> Hidden
                        </>
                      )}
                    </Button>
                  </td>
                  <td className="px-4 py-3">
                    <Select
                      disabled={!canManageQr}
                      value={item.availability_status}
                      onChange={(e) =>
                        updateMedicineControl(item.medicine_id, {
                          availability_status: e.target.value as AvailabilityStatus,
                        })
                      }
                      className="h-8 text-xs w-36"
                    >
                      <option value="auto">Auto (Stock)</option>
                      <option value="in_stock">In Stock</option>
                      <option value="low_stock">Low Stock</option>
                      <option value="out_of_stock">Out of Stock</option>
                      <option value="on_request">On Request</option>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
