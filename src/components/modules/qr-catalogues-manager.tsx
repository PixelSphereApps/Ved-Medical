'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import {
  QrCode,
  Download,
  FileDown,
  Copy,
  Share2,
  RefreshCw,
  ShieldAlert,
  ExternalLink,
  Check,
  Search,
} from 'lucide-react';
import type { Hospital, HospitalCatalogue } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { formatDateTime, generatePublicToken } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export interface HospitalWithQr extends Hospital {
  catalogue: HospitalCatalogue | null;
}

function QrPreview({ url }: { url: string }) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    QRCode.toDataURL(url, {
      width: 240,
      margin: 3,
      errorCorrectionLevel: 'M',
      color: { dark: '#064e3b', light: '#ffffff' },
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(''));
  }, [url]);

  if (!dataUrl) {
    return (
      <div className="h-36 w-36 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-400">
        Generating...
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={dataUrl}
      alt="Hospital Catalogue QR Code"
      className="h-36 w-36 rounded-lg border border-slate-200 bg-white p-1"
    />
  );
}

export function QrCataloguesManager({
  initialHospitals,
  appUrl,
}: {
  initialHospitals: HospitalWithQr[];
  appUrl: string;
}) {
  const router = useRouter();
  const [hospitals, setHospitals] = useState<HospitalWithQr[]>(initialHospitals);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredHospitals = hospitals.filter((h) => {
    const isActive = Boolean(h.catalogue?.is_active);
    if (statusFilter === 'active' && !isActive) return false;
    if (statusFilter === 'inactive' && isActive) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      h.name.toLowerCase().includes(q) ||
      h.hospital_code.toLowerCase().includes(q)
    );
  });

  const origin =
    typeof window !== 'undefined' ? window.location.origin : appUrl;

  function getCatalogueUrl(token: string) {
    return `${origin}/catalogue/${token}`;
  }

  async function copyUrl(hospitalId: string, token: string) {
    await navigator.clipboard.writeText(getCatalogueUrl(token));
    setCopiedId(hospitalId);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function downloadPng(h: HospitalWithQr) {
    if (!h.catalogue) return;
    const dataUrl = await QRCode.toDataURL(getCatalogueUrl(h.catalogue.public_token), {
      width: 600,
      margin: 2,
      color: { dark: '#064e3b', light: '#ffffff' },
    });
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${h.hospital_code}-qr-catalogue.png`;
    a.click();
  }

  async function downloadPdf(h: HospitalWithQr) {
    if (!h.catalogue) return;
    const url = getCatalogueUrl(h.catalogue.public_token);
    const dataUrl = await QRCode.toDataURL(url, {
      width: 600,
      margin: 2,
      color: { dark: '#064e3b', light: '#ffffff' },
    });

    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    doc.setFontSize(18);
    doc.setTextColor(6, 78, 59);
    doc.text('Ved Medical Agency', 105, 30, { align: 'center' });

    doc.setFontSize(11);
    doc.setTextColor(71, 85, 105);
    doc.text('Bhadohi, Uttar Pradesh – 221409, India', 105, 38, { align: 'center' });

    doc.setDrawColor(203, 213, 225);
    doc.line(30, 45, 180, 45);

    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text(h.name, 105, 60, { align: 'center' });

    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Hospital Code: ${h.hospital_code}`, 105, 67, { align: 'center' });

    doc.addImage(dataUrl, 'PNG', 55, 78, 100, 100);

    doc.setFontSize(11);
    doc.setTextColor(13, 148, 136);
    doc.text('Scan to view your personalised medicine rate list', 105, 190, {
      align: 'center',
    });

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(url, 105, 198, { align: 'center' });

    doc.save(`${h.hospital_code}-catalogue-qr.pdf`);
  }

  function shareWhatsApp(h: HospitalWithQr) {
    if (!h.catalogue) return;
    const url = getCatalogueUrl(h.catalogue.public_token);
    const text = `Hello ${h.name},\n\nView your personalised medicine catalogue & latest approved prices from *Ved Medical Agency (Bhadohi, UP)*:\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  }

  async function upsertCatalogue(h: HospitalWithQr, active: boolean, regenerate = false) {
    setBusyId(h.id);
    const supabase = createClient();

    if (h.catalogue) {
      const patch: Record<string, unknown> = { is_active: active };
      if (regenerate) patch.public_token = generatePublicToken();
      const { data } = await supabase
        .from('hospital_catalogues')
        .update(patch)
        .eq('id', h.catalogue.id)
        .select()
        .single();
      if (data) {
        setHospitals((prev) =>
          prev.map((item) => (item.id === h.id ? { ...item, catalogue: data } : item))
        );
      }
    } else {
      const { data } = await supabase
        .from('hospital_catalogues')
        .insert({
          hospital_id: h.id,
          public_token: generatePublicToken(),
          custom_title: `${h.name} – Approved Rate List`,
          is_active: active,
        })
        .select()
        .single();
      if (data) {
        setHospitals((prev) =>
          prev.map((item) => (item.id === h.id ? { ...item, catalogue: data } : item))
        );
      }
    }

    setBusyId(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search hospital name or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
          className="sm:w-44"
        >
          <option value="all">All QR Status</option>
          <option value="active">Active Only</option>
          <option value="inactive">Revoked / None</option>
        </Select>
      </div>

      {filteredHospitals.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-slate-500">
            No hospitals match your search.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredHospitals.map((h) => {
        const cat = h.catalogue;
        const url = cat ? getCatalogueUrl(cat.public_token) : '';

        return (
          <Card key={h.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div>
                <CardTitle>{h.name}</CardTitle>
                <CardDescription>
                  {h.hospital_code} &middot; {h.hospital_groups?.name ?? '—'}
                </CardDescription>
              </div>
              <Badge variant={cat?.is_active ? 'default' : 'secondary'}>
                {cat ? (cat.is_active ? 'QR Active' : 'Revoked') : 'Not Generated'}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              {cat ? (
                <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
                  <QrPreview url={url} />
                  <div className="flex-1 min-w-0 space-y-2 w-full">
                    <div className="text-[11px] text-slate-500">
                      Updated: {formatDateTime(cat.updated_at)}
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 font-mono text-[11px] text-slate-700 break-all">
                      {url}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyUrl(h.id, cat.public_token)}
                      >
                        {copiedId === h.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedId === h.id ? 'Copied' : 'Copy URL'}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => downloadPng(h)}>
                        <Download className="h-3.5 w-3.5" />
                        PNG
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => downloadPdf(h)}>
                        <FileDown className="h-3.5 w-3.5" />
                        PDF
                      </Button>
                      <Button size="sm" variant="teal" onClick={() => shareWhatsApp(h)}>
                        <Share2 className="h-3.5 w-3.5" />
                        WhatsApp
                      </Button>
                      {cat.is_active && (
                        <Link href={`/catalogue/${cat.public_token}`} target="_blank">
                          <Button size="sm" variant="ghost">
                            <ExternalLink className="h-3.5 w-3.5" />
                            Open
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-slate-500">
                  No QR code generated for this hospital yet.
                </div>
              )}

              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                {!cat && (
                  <Button
                    size="sm"
                    disabled={busyId === h.id}
                    onClick={() => upsertCatalogue(h, true)}
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Generate QR Catalogue
                  </Button>
                )}
                {cat && !cat.is_active && (
                  <Button
                    size="sm"
                    disabled={busyId === h.id}
                    onClick={() => upsertCatalogue(h, true)}
                  >
                    Reactivate QR
                  </Button>
                )}
                {cat && cat.is_active && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === h.id}
                    onClick={() => upsertCatalogue(h, false)}
                  >
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                    Revoke QR
                  </Button>
                )}
                {cat && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === h.id}
                    onClick={() => {
                      if (confirm('Regenerate QR token? The previous QR code will stop working.')) {
                        upsertCatalogue(h, true, true);
                      }
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Regenerate
                  </Button>
                )}
                <Link href={`/hospitals/${h.id}`} className="ml-auto">
                  <Button size="sm" variant="ghost">
                    Catalogue Controls
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        );
      })}
        </div>
      )}
    </div>
  );
}
