import { z } from 'zod';

export const medicineGroupSchema = z.object({
  name: z.string().trim().min(2, 'Group name must be at least 2 characters').max(80),
  description: z.string().trim().max(300).optional().nullable(),
  parent_group_id: z.string().uuid().optional().nullable().or(z.literal('')),
  is_active: z.boolean().default(true),
});

export const medicineSchema = z.object({
  sku: z.string().trim().min(2, 'SKU / Medicine code is required').max(50),
  name: z.string().trim().min(2, 'Medicine name is required').max(150),
  generic_name: z.string().trim().max(150).optional().nullable(),
  manufacturer: z.string().trim().max(120).optional().nullable(),
  medicine_group_id: z.string().uuid('Select a valid medicine group'),
  strength: z.string().trim().max(60).optional().nullable(),
  dosage_form: z.string().trim().max(60).optional().nullable(),
  pack_size: z.string().trim().max(60).optional().nullable(),
  unit: z.string().trim().min(1, 'Unit is required').max(40),
  hsn_code: z.string().trim().max(20).optional().nullable(),
  gst_rate: z.coerce.number().min(0).max(100),
  barcode: z.string().trim().max(80).optional().nullable(),
  description: z.string().trim().max(500).optional().nullable(),
  image_url: z.string().trim().url('Invalid image URL').optional().nullable().or(z.literal('')),
  cost_price: z.coerce.number().min(0, 'Cost price cannot be negative').optional(),
  default_selling_price: z.coerce.number().min(0, 'Selling price cannot be negative'),
  mrp: z.coerce.number().min(0, 'MRP cannot be negative').optional().nullable(),
  stock_unit: z.string().trim().min(1).max(40).default('Units'),
  minimum_stock: z.coerce.number().min(0, 'Minimum stock cannot be negative'),
  is_active: z.boolean().default(true),
});

export const hospitalGroupSchema = z.object({
  name: z.string().trim().min(2, 'Group name must be at least 2 characters').max(80),
  description: z.string().trim().max(300).optional().nullable(),
  is_active: z.boolean().default(true),
});

export const hospitalSchema = z.object({
  hospital_code: z
    .string()
    .trim()
    .min(2, 'Hospital code is required')
    .max(30)
    .regex(/^[A-Za-z0-9_-]+$/, 'Use only letters, numbers, - or _'),
  name: z.string().trim().min(2, 'Hospital name is required').max(150),
  hospital_group_id: z.string().uuid('Select a valid hospital group'),
  contact_person: z.string().trim().max(100).optional().nullable(),
  address: z.string().trim().max(250).optional().nullable(),
  city: z.string().trim().max(80).optional().nullable(),
  pin_code: z.string().trim().max(12).optional().nullable(),
  phone: z.string().trim().max(25).optional().nullable(),
  email: z.string().trim().email('Invalid email').optional().nullable().or(z.literal('')),
  notes: z.string().trim().max(500).optional().nullable(),
  is_active: z.boolean().default(true),
});

export const stockMovementSchema = z.object({
  medicine_id: z.string().uuid('Select a medicine'),
  movement_type: z.enum([
    'opening',
    'purchase',
    'adjustment_in',
    'adjustment_out',
    'damaged',
    'expired',
    'sold',
  ]),
  quantity: z.coerce.number().positive('Quantity must be greater than zero'),
  reference: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(300).optional().nullable(),
});

export const priceRuleSchema = z.object({
  medicine_id: z.string().uuid(),
  selling_price: z.coerce.number().min(0, 'Price cannot be negative'),
  effective_from: z.string().optional().nullable(),
  effective_to: z.string().optional().nullable(),
});
