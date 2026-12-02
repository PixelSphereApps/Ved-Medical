'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Save } from 'lucide-react';
import type { Medicine, MedicineGroup } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { medicineSchema } from '@/lib/validations/schemas';
import { Button } from '@/components/ui/button';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface MedicineFormProps {
  groups: MedicineGroup[];
  medicine?: Medicine;
  canViewCost: boolean;
  canManage: boolean;
}

export function MedicineForm({
  groups,
  medicine,
  canViewCost,
  canManage,
}: MedicineFormProps) {
  const router = useRouter();
  const isEdit = Boolean(medicine);

  const [sku, setSku] = useState(medicine?.sku ?? '');
  const [name, setName] = useState(medicine?.name ?? '');
  const [genericName, setGenericName] = useState(medicine?.generic_name ?? '');
  const [manufacturer, setManufacturer] = useState(medicine?.manufacturer ?? '');
  const [groupId, setGroupId] = useState(
    medicine?.medicine_group_id ?? groups[0]?.id ?? ''
  );
  const [strength, setStrength] = useState(medicine?.strength ?? '');
  const [dosageForm, setDosageForm] = useState(medicine?.dosage_form ?? '');
  const [packSize, setPackSize] = useState(medicine?.pack_size ?? '');
  const [unit, setUnit] = useState(medicine?.unit ?? 'Strip');
  const [hsnCode, setHsnCode] = useState(medicine?.hsn_code ?? '');
  const [gstRate, setGstRate] = useState(String(medicine?.gst_rate ?? 12));
  const [barcode, setBarcode] = useState(medicine?.barcode ?? '');
  const [description, setDescription] = useState(medicine?.description ?? '');
  const [imageUrl, setImageUrl] = useState(medicine?.image_url ?? '');
  const [costPrice, setCostPrice] = useState(
    medicine?.cost_price !== undefined ? String(medicine.cost_price) : '0'
  );
  const [sellingPrice, setSellingPrice] = useState(
    String(medicine?.default_selling_price ?? 0)
  );
  const [mrp, setMrp] = useState(
    medicine?.mrp !== null && medicine?.mrp !== undefined ? String(medicine.mrp) : ''
  );
  const [stockUnit, setStockUnit] = useState(medicine?.stock_unit ?? 'Units');
  const [minimumStock, setMinimumStock] = useState(
    String(medicine?.minimum_stock ?? 10)
  );
  const [openingStock, setOpeningStock] = useState('0');
  const [isActive, setIsActive] = useState(medicine?.is_active ?? true);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canManage) return;
    setError(null);
    setSuccess(null);

    const parsed = medicineSchema.safeParse({
      sku,
      name,
      generic_name: genericName || null,
      manufacturer: manufacturer || null,
      medicine_group_id: groupId,
      strength: strength || null,
      dosage_form: dosageForm || null,
      pack_size: packSize || null,
      unit,
      hsn_code: hsnCode || null,
      gst_rate: gstRate,
      barcode: barcode || null,
      description: description || null,
      image_url: imageUrl || null,
      cost_price: canViewCost ? costPrice : undefined,
      default_selling_price: sellingPrice,
      mrp: mrp === '' ? null : mrp,
      stock_unit: stockUnit,
      minimum_stock: minimumStock,
      is_active: isActive,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check form fields.');
      return;
    }

    setSaving(true);
    const supabase = createClient();

    try {
      const payload: Record<string, unknown> = {
        sku: parsed.data.sku,
        name: parsed.data.name,
        generic_name: parsed.data.generic_name,
        manufacturer: parsed.data.manufacturer,
        medicine_group_id: parsed.data.medicine_group_id,
        strength: parsed.data.strength,
        dosage_form: parsed.data.dosage_form,
        pack_size: parsed.data.pack_size,
        unit: parsed.data.unit,
        hsn_code: parsed.data.hsn_code,
        gst_rate: parsed.data.gst_rate,
        barcode: parsed.data.barcode,
        description: parsed.data.description,
        image_url: parsed.data.image_url || null,
        default_selling_price: parsed.data.default_selling_price,
        mrp: parsed.data.mrp ?? null,
        stock_unit: parsed.data.stock_unit,
        minimum_stock: parsed.data.minimum_stock,
        is_active: parsed.data.is_active,
      };

      if (canViewCost && parsed.data.cost_price !== undefined) {
        payload.cost_price = parsed.data.cost_price;
      }

      if (isEdit && medicine) {
        const { error: dbErr } = await supabase
          .from('medicines')
          .update(payload)
          .eq('id', medicine.id);

        if (dbErr) {
          if (dbErr.code === '23505') {
            throw new Error(`SKU "${parsed.data.sku}" already exists.`);
          }
          throw dbErr;
        }

        // Record price history if default selling price changed
        const { data: userData } = await supabase.auth.getUser();
        if (
          Number(medicine.default_selling_price) !==
          Number(parsed.data.default_selling_price)
        ) {
          await supabase.from('medicine_price_history').insert({
            medicine_id: medicine.id,
            price_type: 'default',
            old_price: medicine.default_selling_price,
            new_price: parsed.data.default_selling_price,
            changed_by: userData.user?.id ?? null,
          });
        }

        if (
          canViewCost &&
          parsed.data.cost_price !== undefined &&
          Number(medicine.cost_price ?? 0) !== Number(parsed.data.cost_price)
        ) {
          await supabase.from('medicine_price_history').insert({
            medicine_id: medicine.id,
            price_type: 'cost',
            old_price: medicine.cost_price ?? 0,
            new_price: parsed.data.cost_price,
            changed_by: userData.user?.id ?? null,
          });
        }

        setSuccess('Medicine updated successfully.');
        router.refresh();
      } else {
        const { data: inserted, error: dbErr } = await supabase
          .from('medicines')
          .insert(payload)
          .select('id')
          .single();

        if (dbErr) {
          if (dbErr.code === '23505') {
            throw new Error(`SKU "${parsed.data.sku}" already exists.`);
          }
          throw dbErr;
        }

        const openingQty = Number(openingStock);
        if (inserted && openingQty > 0) {
          const { error: stockErr } = await supabase.rpc('record_stock_movement', {
            p_medicine_id: inserted.id,
            p_movement_type: 'opening',
            p_quantity: openingQty,
            p_reference: 'OPENING',
            p_notes: 'Opening stock on medicine creation',
          });
          if (stockErr) {
            throw new Error(`Medicine created, but opening stock failed: ${stockErr.message}`);
          }
        }

        router.push(`/medicines/${inserted.id}`);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save medicine.');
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
          <CardTitle>Core Product Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="name">Medicine Name *</Label>
            <Input
              id="name"
              required
              disabled={!canManage}
              placeholder="e.g., Paracetamol 500mg"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sku">Unique SKU / Code *</Label>
            <Input
              id="sku"
              required
              disabled={!canManage}
              placeholder="e.g., VMA-PCM-500"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="group">Medicine Group *</Label>
            <Select
              id="group"
              required
              disabled={!canManage}
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
            >
              <option value="">Select group...</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="generic">Generic Name</Label>
            <Input
              id="generic"
              disabled={!canManage}
              placeholder="e.g., Paracetamol IP"
              value={genericName}
              onChange={(e) => setGenericName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="manufacturer">Brand / Manufacturer</Label>
            <Input
              id="manufacturer"
              disabled={!canManage}
              placeholder="e.g., Cipla Ltd"
              value={manufacturer}
              onChange={(e) => setManufacturer(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="strength">Strength</Label>
            <Input
              id="strength"
              disabled={!canManage}
              placeholder="e.g., 500 mg"
              value={strength}
              onChange={(e) => setStrength(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dosage">Dosage Form</Label>
            <Input
              id="dosage"
              disabled={!canManage}
              placeholder="e.g., Tablet, Syrup, Injection"
              value={dosageForm}
              onChange={(e) => setDosageForm(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="packSize">Pack Size</Label>
            <Input
              id="packSize"
              disabled={!canManage}
              placeholder="e.g., 10x10 Strips"
              value={packSize}
              onChange={(e) => setPackSize(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="unit">Unit / Pack Type *</Label>
            <Input
              id="unit"
              required
              disabled={!canManage}
              placeholder="e.g., Strip, Box, Bottle"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="hsn">HSN Code</Label>
            <Input
              id="hsn"
              disabled={!canManage}
              placeholder="e.g., 30049099"
              value={hsnCode}
              onChange={(e) => setHsnCode(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gst">GST Rate (%)</Label>
            <Input
              id="gst"
              type="number"
              step="0.01"
              min="0"
              max="100"
              disabled={!canManage}
              value={gstRate}
              onChange={(e) => setGstRate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="barcode">Barcode</Label>
            <Input
              id="barcode"
              disabled={!canManage}
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="imageUrl">Product Image URL (Optional)</Label>
            <Input
              id="imageUrl"
              type="url"
              disabled={!canManage}
              placeholder="https://..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="status">Status</Label>
            <Select
              id="status"
              disabled={!canManage}
              value={isActive ? 'active' : 'inactive'}
              onChange={(e) => setIsActive(e.target.value === 'active')}
            >
              <option value="active">Active</option>
              <option value="inactive">Archived / Inactive</option>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
            <Label htmlFor="desc">Description</Label>
            <Textarea
              id="desc"
              disabled={!canManage}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pricing &amp; Inventory Thresholds</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {canViewCost && (
            <div className="space-y-1.5">
              <Label htmlFor="costPrice">Purchase / Cost Price (₹)</Label>
              <Input
                id="costPrice"
                type="number"
                step="0.01"
                min="0"
                disabled={!canManage}
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="sellingPrice">Default Selling Price (₹) *</Label>
            <Input
              id="sellingPrice"
              type="number"
              step="0.01"
              min="0"
              required
              disabled={!canManage}
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mrp">MRP (₹)</Label>
            <Input
              id="mrp"
              type="number"
              step="0.01"
              min="0"
              disabled={!canManage}
              value={mrp}
              onChange={(e) => setMrp(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="stockUnit">Stock Unit *</Label>
            <Input
              id="stockUnit"
              required
              disabled={!canManage}
              value={stockUnit}
              onChange={(e) => setStockUnit(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="minStock">Minimum Stock / Reorder Level *</Label>
            <Input
              id="minStock"
              type="number"
              step="0.01"
              min="0"
              required
              disabled={!canManage}
              value={minimumStock}
              onChange={(e) => setMinimumStock(e.target.value)}
            />
          </div>
          {!isEdit && (
            <div className="space-y-1.5">
              <Label htmlFor="openingStock">Opening Stock Quantity</Label>
              <Input
                id="openingStock"
                type="number"
                step="0.01"
                min="0"
                disabled={!canManage}
                value={openingStock}
                onChange={(e) => setOpeningStock(e.target.value)}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {canManage && (
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/medicines')}
          >
            Back to Medicines
          </Button>
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Medicine'}
          </Button>
        </div>
      )}
    </form>
  );
}
