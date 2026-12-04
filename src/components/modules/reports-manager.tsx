'use client';

import React, { useState } from 'react';
import ExcelJS from 'exceljs';
import { Download, FileSpreadsheet, BarChart3 } from 'lucide-react';
import { formatDateTime, formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select } from '@/components/ui/input';

type ReportKey =
  | 'medicine_list'
  | 'low_stock'
  | 'out_of_stock'
  | 'stock_movements'
  | 'hospital_list'
  | 'active_qr'
  | 'hospital_prices'
  | 'price_history';

export interface ReportsData {
  medicines: Array<{
    sku: string;
    name: string;
    group_name: string;
    manufacturer: string | null;
    default_selling_price: number;
    mrp: number | null;
    available_quantity: number;
    minimum_stock: number;
    stock_unit: string;
    cost_price?: number;
  }>;
  movements: Array<{
    medicine_name: string;
    sku: string;
    movement_type: string;
    quantity_delta: number;
    balance_after: number;
    reference: string | null;
    created_at: string;
  }>;
  hospitals: Array<{
    hospital_code: string;
    name: string;
    group_name: string;
    city: string | null;
    phone: string | null;
    qr_active: boolean;
    public_token: string | null;
  }>;
  hospitalPrices: Array<{
    hospital_name: string;
    hospital_code: string;
    medicine_name: string;
    sku: string;
    selling_price: number;
    effective_from: string | null;
    effective_to: string | null;
  }>;
  priceHistory: Array<{
    medicine_name: string;
    price_type: string;
    old_price: number | null;
    new_price: number;
    changed_at: string;
  }>;
}

export function ReportsManager({
  data,
  canViewCost,
}: {
  data: ReportsData;
  canViewCost: boolean;
}) {
  const [report, setReport] = useState<ReportKey>('medicine_list');

  function getTableData(): { headers: string[]; rows: (string | number)[][] } {
    switch (report) {
      case 'medicine_list': {
        const headers = [
          'SKU',
          'Medicine Name',
          'Group',
          'Manufacturer',
          ...(canViewCost ? ['Cost Price (INR)'] : []),
          'Default Selling Price (INR)',
          'MRP (INR)',
          'Stock',
          'Unit',
        ];
        const rows = data.medicines.map((m) => [
          m.sku,
          m.name,
          m.group_name,
          m.manufacturer ?? '',
          ...(canViewCost ? [m.cost_price ?? 0] : []),
          m.default_selling_price,
          m.mrp ?? '',
          m.available_quantity,
          m.stock_unit,
        ]);
        return { headers, rows };
      }
      case 'low_stock': {
        const headers = ['SKU', 'Medicine Name', 'Group', 'Available', 'Minimum', 'Unit'];
        const rows = data.medicines
          .filter((m) => m.available_quantity > 0 && m.available_quantity <= m.minimum_stock)
          .map((m) => [
            m.sku,
            m.name,
            m.group_name,
            m.available_quantity,
            m.minimum_stock,
            m.stock_unit,
          ]);
        return { headers, rows };
      }
      case 'out_of_stock': {
        const headers = ['SKU', 'Medicine Name', 'Group', 'Available', 'Unit'];
        const rows = data.medicines
          .filter((m) => m.available_quantity <= 0)
          .map((m) => [m.sku, m.name, m.group_name, m.available_quantity, m.stock_unit]);
        return { headers, rows };
      }
      case 'stock_movements': {
        const headers = ['Date', 'SKU', 'Medicine', 'Type', 'Delta', 'Balance After', 'Reference'];
        const rows = data.movements.map((mv) => [
          formatDateTime(mv.created_at),
          mv.sku,
          mv.medicine_name,
          mv.movement_type,
          mv.quantity_delta,
          mv.balance_after,
          mv.reference ?? '',
        ]);
        return { headers, rows };
      }
      case 'hospital_list': {
        const headers = ['Code', 'Hospital Name', 'Group', 'City', 'Phone', 'QR Status'];
        const rows = data.hospitals.map((h) => [
          h.hospital_code,
          h.name,
          h.group_name,
          h.city ?? '',
          h.phone ?? '',
          h.qr_active ? 'Active' : 'Inactive',
        ]);
        return { headers, rows };
      }
      case 'active_qr': {
        const headers = ['Code', 'Hospital Name', 'Group', 'Public Token'];
        const rows = data.hospitals
          .filter((h) => h.qr_active)
          .map((h) => [h.hospital_code, h.name, h.group_name, h.public_token ?? '']);
        return { headers, rows };
      }
      case 'hospital_prices': {
        const headers = [
          'Hospital Code',
          'Hospital Name',
          'SKU',
          'Medicine',
          'Special Price (INR)',
          'Effective From',
          'Effective To',
        ];
        const rows = data.hospitalPrices.map((hp) => [
          hp.hospital_code,
          hp.hospital_name,
          hp.sku,
          hp.medicine_name,
          hp.selling_price,
          hp.effective_from ?? '',
          hp.effective_to ?? '',
        ]);
        return { headers, rows };
      }
      case 'price_history': {
        const headers = ['Date', 'Medicine', 'Tier', 'Old Price (INR)', 'New Price (INR)'];
        const rows = data.priceHistory
          .filter((ph) => canViewCost || ph.price_type !== 'cost')
          .map((ph) => [
            formatDateTime(ph.changed_at),
            ph.medicine_name,
            ph.price_type.toUpperCase(),
            ph.old_price !== null ? formatINR(ph.old_price) : '—',
            formatINR(ph.new_price),
          ]);
        return { headers, rows };
      }
    }
  }

  const { headers, rows } = getTableData();

  async function exportExcel() {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Report');
    ws.addRow(headers);
    ws.getRow(1).font = { bold: true };
    rows.forEach((r) => ws.addRow(r));
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medicine-sphere-${report}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportCsv() {
    const escape = (v: string | number) => {
      const s = String(v ?? '');
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join(
      '\n'
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medicine-sphere-${report}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 space-y-0">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-teal-600" />
              Select Report
            </CardTitle>
            <CardDescription>
              Preview and export operational reports in Excel (.xlsx) or CSV.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Select
              value={report}
              onChange={(e) => setReport(e.target.value as ReportKey)}
              className="w-full sm:w-60"
            >
              <option value="medicine_list">Medicine Master List</option>
              <option value="low_stock">Low-Stock Medicines</option>
              <option value="out_of_stock">Out-of-Stock Medicines</option>
              <option value="stock_movements">Stock Movement Report</option>
              <option value="hospital_list">Hospital List</option>
              <option value="active_qr">Active QR Catalogues</option>
              <option value="hospital_prices">Hospital-Specific Prices</option>
              <option value="price_history">Price Change History</option>
            </Select>
            <Button variant="outline" onClick={exportCsv}>
              <Download className="h-4 w-4" />
              CSV
            </Button>
            <Button onClick={exportExcel}>
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {rows.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No records available for this report.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  {headers.map((h) => (
                    <th key={h} className="px-4 py-3 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    {r.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-2.5 text-slate-700">
                        {String(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
