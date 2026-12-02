'use client';

import React, { useState } from 'react';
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
}

const TEMPLATE_HEADERS = [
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

export function BulkImportManager({
  existingSkus,
  groups,
  canViewCost,
}: {
  existingSkus: string[];
  groups: MedicineGroup[];
  canViewCost: boolean;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<ParsedImportRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState<{
    imported: number;
    skipped: number;
    errors: string[];
  } | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const existingSkuSet = new Set(existingSkus.map((s) => s.toUpperCase()));

  async function downloadTemplate() {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Medicines');
    ws.addRow(TEMPLATE_HEADERS);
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
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ved-medical-medicine-import-template.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  }

  function validateRow(raw: Record<string, string>, rowNumber: number, seenSkus: Set<string>): ParsedImportRow {
    const errors: string[] = [];
    const name = (raw['Medicine Name'] ?? '').trim();
    const sku = (raw['SKU'] ?? '').trim().toUpperCase();
    const group_name = (raw['Medicine Group'] ?? '').trim();
    const unit = (raw['Unit'] ?? 'Strip').trim() || 'Strip';
    const cost_price = Number(raw['Cost Price'] ?? 0);
    const default_selling_price = Number(raw['Default Selling Price'] ?? 0);
    const mrpRaw = (raw['MRP'] ?? '').trim();
    const mrp = mrpRaw === '' ? null : Number(mrpRaw);
    const gst_rate = Number(raw['GST Rate'] ?? 12);
    const opening_stock = Number(raw['Opening Stock'] ?? 0);
    const minimum_stock = Number(raw['Minimum Stock'] ?? 10);

    if (!name) errors.push('Missing Medicine Name');
    if (!sku) errors.push('Missing SKU');
    if (!group_name) errors.push('Missing Medicine Group');
    if (sku && existingSkuSet.has(sku)) errors.push('SKU already exists in database');
    if (sku && seenSkus.has(sku)) errors.push('Duplicate SKU in file');
    if (sku) seenSkus.add(sku);

    if (Number.isNaN(cost_price) || cost_price < 0) errors.push('Invalid Cost Price');
    if (Number.isNaN(default_selling_price) || default_selling_price < 0) {
      errors.push('Invalid Selling Price');
    }
    if (mrp !== null && (Number.isNaN(mrp) || mrp < 0)) errors.push('Invalid MRP');
    if (Number.isNaN(gst_rate) || gst_rate < 0 || gst_rate > 100) errors.push('Invalid GST Rate');
    if (Number.isNaN(opening_stock) || opening_stock < 0) errors.push('Invalid Opening Stock');
    if (Number.isNaN(minimum_stock) || minimum_stock < 0) errors.push('Invalid Minimum Stock');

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
          parsed.push(validateRow(rec, i + 1, seen));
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
        parsed.push(validateRow(rec, rowNumber, seen));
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

    const groupMap = new Map(groups.map((g) => [g.name.toLowerCase(), g.id]));
    let imported = 0;
    const importErrors: string[] = [];

    for (const row of validRows) {
      try {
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
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-teal-600" />
            Step 1 &amp; 2: Download Template &amp; Upload File
          </CardTitle>
          <CardDescription>
            Supports .xlsx and .csv files. Existing SKUs are never overwritten silently.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <Button type="button" variant="outline" onClick={downloadTemplate}>
            <Download className="h-4 w-4" />
            Download Sample Excel Template
          </Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">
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
              Import Complete: {summary.imported} imported, {summary.skipped} skipped.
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
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Preview &amp; Validation ({rows.length} rows)</CardTitle>
              <CardDescription>
                {validRows.length} valid &middot; {invalidRows.length} invalid/duplicate
              </CardDescription>
            </div>
            <Button
              type="button"
              disabled={validRows.length === 0 || importing}
              onClick={confirmImport}
            >
              {importing
                ? 'Importing...'
                : `Confirm & Import ${validRows.length} Valid Record(s)`}
            </Button>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5">Row</th>
                  <th className="px-3 py-2.5">Medicine / SKU</th>
                  <th className="px-3 py-2.5">Group</th>
                  <th className="px-3 py-2.5 text-right">Selling Price</th>
                  <th className="px-3 py-2.5 text-right">Opening Stock</th>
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
                    <td className="px-3 py-2.5">{r.group_name || '—'}</td>
                    <td className="px-3 py-2.5 text-right font-medium">
                      {formatINR(r.default_selling_price)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {r.opening_stock} {r.unit}
                    </td>
                    <td className="px-3 py-2.5">
                      {r.errors.length === 0 ? (
                        <Badge variant="default">Valid</Badge>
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
