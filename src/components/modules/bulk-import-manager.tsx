'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import ExcelJS from 'exceljs';
import {
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';
import type { MedicineGroup } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export interface ExistingMedicinePriceRef {
  id: string;
  sku: string;
  name: string;
  cost_price?: number;
  default_selling_price: number;
  mrp: number | null;
}

interface ParsedImportRow {
  rowNumber: number;
  name: string;
  sku: string;
  generic_name: string;
  manufacturer: string;
  group_name: string;
  strength: string;
  pack_size: string;
  unit: string;
  cost_price: number;
  default_selling_price: number;
  mrp: number | null;
  gst_rate: number;
  opening_stock: number;
  minimum_stock: number;
  errors: string[];
  warnings: string[];
}

const CREATE_HEADERS = [
  'Medicine Name',
  'SKU',
  'Generic Name',
  'Manufacturer',
  'Medicine Group',
  'Strength',
  'Pack Size',
  'Unit',
  'Cost Price',
  'Default Selling Price',
  'MRP',
  'GST Rate',
  'Opening Stock',
  'Minimum Stock',
];

const PRICE_UPDATE_HEADERS = [
  'SKU',
  'Cost Price',
  'Default Selling Price',
  'MRP',
];

export function BulkImportManager({
  existingMedicines,
  groups,
  canViewCost,
}: {
  existingMedicines: ExistingMedicinePriceRef[];
  groups: MedicineGroup[];
  canViewCost: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<'create' | 'update_prices'>('create');
  const [rows, setRows] = useState<ParsedImportRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState<{
    imported: number;
    skipped: number;
    errors: string[];
  } | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const existingBySku = useMemo(
    () =>
      new Map(existingMedicines.map((m) => [m.sku.toUpperCase(), m])),
    [existingMedicines]
  );

  function switchMode(nextMode: 'create' | 'update_prices') {
    setMode(nextMode);
    setRows([]);
    setSummary(null);
    setParseError(null);
  }

  async function downloadTemplate() {
    const wb = new ExcelJS.Workbook();
    if (mode === 'create') {
      const ws = wb.addWorksheet('Medicines');
      ws.addRow(CREATE_HEADERS);
      ws.addRow([
        'Azithromycin 500mg',
        'VMA-AZM-500',
        'Azithromycin IP',
        'Cipla Ltd',
        groups[0]?.name ?? 'Antibiotics',
        '500 mg',
        '10x5 Strips',
        'Box',
        45.0,
        62.0,
        85.0,
        12,
        100,
        20,
      ]);
      ws.getRow(1).font = { bold: true };
    } else {
      const ws = wb.addWorksheet('PriceUpdates');
      ws.addRow(PRICE_UPDATE_HEADERS);
      const sample = existingMedicines[0];
      ws.addRow([
        sample?.sku ?? 'VMA-PCM-500',
        canViewCost ? sample?.cost_price ?? 8.5 : 0,
        sample?.default_selling_price ?? 12.0,
        sample?.mrp ?? 18.0,
      ]);
      ws.getRow(1).font = { bold: true };
    }

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      mode === 'create'
        ? 'medicine-sphere-import-template.xlsx'
        : 'medicine-sphere-price-update-template.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  }

  function validateRow(
    raw: Record<string, string>,
    rowNumber: number,
    seenSkus: Set<string>,
    activeMode: 'create' | 'update_prices'
  ): ParsedImportRow {
    const errors: string[] = [];
    const warnings: string[] = [];
    const sku = (raw['SKU'] ?? '').trim().toUpperCase();
    const existingMed = sku ? existingBySku.get(sku) : undefined;

    const name =
      activeMode === 'update_prices'
        ? existingMed?.name ?? (raw['Medicine Name'] ?? '').trim()
        : (raw['Medicine Name'] ?? '').trim();

    const group_name = (raw['Medicine Group'] ?? '').trim();
    const unit = (raw['Unit'] ?? 'Strip').trim() || 'Strip';
    const cost_price = Number(raw['Cost Price'] ?? 0);
    const default_selling_price = Number(raw['Default Selling Price'] ?? 0);
    const mrpRaw = (raw['MRP'] ?? '').trim();
    const mrp = mrpRaw === '' ? null : Number(mrpRaw);
    const gst_rate = Number(raw['GST Rate'] ?? 12);
    const opening_stock = Number(raw['Opening Stock'] ?? 0);
    const minimum_stock = Number(raw['Minimum Stock'] ?? 10);

    if (!sku) errors.push('Missing SKU');
    if (sku && seenSkus.has(sku)) errors.push('Duplicate SKU in file');
    if (sku) seenSkus.add(sku);

    if (activeMode === 'create') {
      if (!name) errors.push('Missing Medicine Name');
      if (!group_name) errors.push('Missing Medicine Group');
      if (existingMed) errors.push('SKU already exists in database');
    } else {
      if (sku && !existingMed) errors.push('SKU not found in database');
    }

    if (Number.isNaN(cost_price) || cost_price < 0) errors.push('Invalid Cost Price');
    if (Number.isNaN(default_selling_price) || default_selling_price < 0) {
      errors.push('Invalid Selling Price');
    }
    if (mrp !== null && (Number.isNaN(mrp) || mrp < 0)) errors.push('Invalid MRP');
    if (activeMode === 'create') {
      if (Number.isNaN(gst_rate) || gst_rate < 0 || gst_rate > 100) errors.push('Invalid GST Rate');
      if (Number.isNaN(opening_stock) || opening_stock < 0) errors.push('Invalid Opening Stock');
      if (Number.isNaN(minimum_stock) || minimum_stock < 0) errors.push('Invalid Minimum Stock');
    }

    const effectiveCp = canViewCost
      ? cost_price
      : Number(existingMed?.cost_price ?? 0);
    if (
      canViewCost &&
      !Number.isNaN(default_selling_price) &&
      !Number.isNaN(effectiveCp) &&
      default_selling_price <= effectiveCp
    ) {
      warnings.push('SP ≤ CP');
    }
    if (mrp !== null && !Number.isNaN(mrp) && default_selling_price > mrp) {
      warnings.push('SP > MRP');
    }

    return {
      rowNumber,
      name,
      sku,
      generic_name: (raw['Generic Name'] ?? '').trim(),
      manufacturer: (raw['Manufacturer'] ?? '').trim(),
      group_name,
      strength: (raw['Strength'] ?? '').trim(),
      pack_size: (raw['Pack Size'] ?? '').trim(),
      unit,
      cost_price: Number.isNaN(cost_price) ? 0 : cost_price,
      default_selling_price: Number.isNaN(default_selling_price) ? 0 : default_selling_price,
      mrp: mrp !== null && !Number.isNaN(mrp) ? mrp : null,
      gst_rate: Number.isNaN(gst_rate) ? 12 : gst_rate,
      opening_stock: Number.isNaN(opening_stock) ? 0 : opening_stock,
      minimum_stock: Number.isNaN(minimum_stock) ? 10 : minimum_stock,
      errors,
      warnings,
    };
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError(null);
    setSummary(null);

    try {
      const wb = new ExcelJS.Workbook();
      const buffer = await file.arrayBuffer();

      if (file.name.toLowerCase().endsWith('.csv')) {
        const text = new TextDecoder().decode(buffer);
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2) throw new Error('CSV file must have a header and at least one row.');
        const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
        const seen = new Set<string>();
        const parsed: ParsedImportRow[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
          const rec: Record<string, string> = {};
          headers.forEach((h, idx) => {
            rec[h] = cols[idx] ?? '';
          });
          parsed.push(validateRow(rec, i + 1, seen, mode));
        }
        setRows(parsed);
        return;
      }

      await wb.xlsx.load(buffer);
      const ws = wb.worksheets[0];
      if (!ws) throw new Error('No worksheet found in Excel file.');

      const headers: string[] = [];
      ws.getRow(1).eachCell((cell, colNum) => {
        headers[colNum] = String(cell.value ?? '').trim();
      });

      const seen = new Set<string>();
      const parsed: ParsedImportRow[] = [];
      ws.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const rec: Record<string, string> = {};
        headers.forEach((h, colNum) => {
          if (!h) return;
          const val = row.getCell(colNum).value;
          rec[h] = val !== null && val !== undefined ? String(val).trim() : '';
        });
        if (Object.values(rec).every((v) => v === '')) return;
        parsed.push(validateRow(rec, rowNumber, seen, mode));
      });

      setRows(parsed);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Failed to parse file.');
    }
  }

  const validRows = rows.filter((r) => r.errors.length === 0);
  const invalidRows = rows.filter((r) => r.errors.length > 0);

  async function confirmImport() {
    if (validRows.length === 0) return;
    setImporting(true);
    const supabase = createClient();
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id ?? null;

    const groupMap = new Map(groups.map((g) => [g.name.toLowerCase(), g.id]));
    let imported = 0;
    const importErrors: string[] = [];

    for (const row of validRows) {
      try {
        if (mode === 'update_prices') {
          const existing = existingBySku.get(row.sku);
          if (!existing) throw new Error('SKU not found');

          const patch: Record<string, unknown> = {
            default_selling_price: row.default_selling_price,
            mrp: row.mrp,
          };
          if (canViewCost) patch.cost_price = row.cost_price;

          const { error: updErr } = await supabase
            .from('medicines')
            .update(patch)
            .eq('id', existing.id);
          if (updErr) throw updErr;

          if (Number(existing.default_selling_price) !== Number(row.default_selling_price)) {
            await supabase.from('medicine_price_history').insert({
              medicine_id: existing.id,
              price_type: 'default',
              old_price: existing.default_selling_price,
              new_price: row.default_selling_price,
              changed_by: userId,
            });
          }

          if (canViewCost && Number(existing.cost_price ?? 0) !== Number(row.cost_price)) {
            await supabase.from('medicine_price_history').insert({
              medicine_id: existing.id,
              price_type: 'cost',
              old_price: existing.cost_price ?? 0,
              new_price: row.cost_price,
              changed_by: userId,
            });
          }

          imported++;
          continue;
        }

        let groupId = groupMap.get(row.group_name.toLowerCase());
        if (!groupId) {
          const { data: newGroup, error: gErr } = await supabase
            .from('medicine_groups')
            .insert({ name: row.group_name })
            .select('id')
            .single();
          if (gErr) throw gErr;
          groupId = newGroup.id;
          groupMap.set(row.group_name.toLowerCase(), groupId!);
        }

        const { data: inserted, error: mErr } = await supabase
          .from('medicines')
          .insert({
            sku: row.sku,
            name: row.name,
            generic_name: row.generic_name || null,
            manufacturer: row.manufacturer || null,
            medicine_group_id: groupId,
            strength: row.strength || null,
            pack_size: row.pack_size || null,
            unit: row.unit,
            gst_rate: row.gst_rate,
            cost_price: canViewCost ? row.cost_price : 0,
            default_selling_price: row.default_selling_price,
            mrp: row.mrp,
            stock_unit: row.unit,
            minimum_stock: row.minimum_stock,
          })
          .select('id')
          .single();

        if (mErr) throw mErr;

        if (inserted && row.opening_stock > 0) {
          await supabase.rpc('record_stock_movement', {
            p_medicine_id: inserted.id,
            p_movement_type: 'opening',
            p_quantity: row.opening_stock,
            p_reference: 'BULK-IMPORT',
            p_notes: 'Opening stock from bulk import',
          });
        }
        imported++;
      } catch (err) {
        importErrors.push(
          `Row ${row.rowNumber} (${row.sku}): ${err instanceof Error ? err.message : 'Failed'}`
        );
      }
    }

    setSummary({
      imported,
      skipped: invalidRows.length + importErrors.length,
      errors: importErrors,
    });
    setImporting(false);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={mode === 'create' ? 'default' : 'outline'}
          onClick={() => switchMode('create')}
        >
          Import New Medicines
        </Button>
        <Button
          type="button"
          variant={mode === 'update_prices' ? 'default' : 'outline'}
          onClick={() => switchMode('update_prices')}
        >
          Update Existing Prices (by SKU)
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-teal-600" />
            {mode === 'create'
              ? 'Step 1 & 2: Download Template & Upload New Medicines'
              : 'Step 1 & 2: Download Price Template & Upload Revised Rates'}
          </CardTitle>
          <CardDescription>
            {mode === 'create'
              ? 'Supports .xlsx and .csv files. Existing SKUs are never overwritten.'
              : 'Matches existing medicines by SKU and updates CP, SP, MRP, and price history.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <Button type="button" variant="outline" onClick={downloadTemplate}>
            <Download className="h-4 w-4" />
            {mode === 'create'
              ? 'Download Medicine Template'
              : 'Download Price Update Template'}
          </Button>
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">
            <Upload className="h-4 w-4" />
            <span>Upload .xlsx / .csv</span>
            <input
              type="file"
              accept=".xlsx,.csv"
              className="hidden"
              onChange={handleFileUpload}
            />
          </label>
        </CardContent>
      </Card>

      {parseError && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{parseError}</span>
        </div>
      )}

      {summary && (
        <Card className="border-emerald-300 bg-emerald-50/50">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
              <CheckCircle2 className="h-4 w-4" />
              {mode === 'create' ? 'Import Complete' : 'Price Update Complete'}:{' '}
              {summary.imported} updated/imported, {summary.skipped} skipped.
            </div>
            {summary.errors.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-red-700 space-y-0.5">
                {summary.errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {rows.length > 0 && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 space-y-0">
            <div className="space-y-1">
              <CardTitle>Preview &amp; Validation ({rows.length} rows)</CardTitle>
              <CardDescription>
                {validRows.length} valid &middot; {invalidRows.length} invalid
              </CardDescription>
            </div>
            <Button
              type="button"
              disabled={validRows.length === 0 || importing}
              onClick={confirmImport}
            >
              {importing
                ? 'Processing...'
                : mode === 'create'
                ? `Confirm & Import ${validRows.length} Record(s)`
                : `Confirm & Update ${validRows.length} Price(s)`}
            </Button>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5">Row</th>
                  <th className="px-3 py-2.5">Medicine / SKU</th>
                  {mode === 'create' && <th className="px-3 py-2.5">Group</th>}
                  {canViewCost && <th className="px-3 py-2.5 text-right">New CP</th>}
                  <th className="px-3 py-2.5 text-right">New SP</th>
                  <th className="px-3 py-2.5 text-right">New MRP</th>
                  <th className="px-3 py-2.5">Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr
                    key={r.rowNumber}
                    className={r.errors.length > 0 ? 'bg-red-50/50' : ''}
                  >
                    <td className="px-3 py-2.5 text-slate-500">#{r.rowNumber}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900">{r.name || '—'}</div>
                      <div className="text-slate-500">{r.sku || '—'}</div>
                    </td>
                    {mode === 'create' && (
                      <td className="px-3 py-2.5">{r.group_name || '—'}</td>
                    )}
                    {canViewCost && (
                      <td className="px-3 py-2.5 text-right text-slate-600">
                        {formatINR(r.cost_price)}
                      </td>
                    )}
                    <td className="px-3 py-2.5 text-right font-medium text-emerald-900">
                      {formatINR(r.default_selling_price)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-600">
                      {formatINR(r.mrp)}
                    </td>
                    <td className="px-3 py-2.5">
                      {r.errors.length === 0 ? (
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="default">Valid</Badge>
                          {r.warnings.map((w) => (
                            <Badge key={w} variant="warning">
                              {w}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <div className="text-red-700 font-medium">
                          {r.errors.join('; ')}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
