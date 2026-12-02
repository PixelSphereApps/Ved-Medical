export type UserRole = 'owner_admin' | 'employee';

export interface StaffPermissions {
  can_view_cost_price: boolean;
  can_manage_medicines: boolean;
  can_manage_stock: boolean;
  can_manage_hospitals: boolean;
  can_manage_pricing: boolean;
  can_manage_qr: boolean;
  can_import_bulk: boolean;
  can_view_reports: boolean;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  role: UserRole;
  permissions: StaffPermissions;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MedicineGroup {
  id: string;
  name: string;
  description: string | null;
  parent_group_id: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Medicine {
  id: string;
  sku: string;
  name: string;
  generic_name: string | null;
  manufacturer: string | null;
  medicine_group_id: string;
  strength: string | null;
  dosage_form: string | null;
  pack_size: string | null;
  unit: string;
  hsn_code: string | null;
  gst_rate: number;
  barcode: string | null;
  description: string | null;
  image_url: string | null;
  cost_price?: number; // Omitted when user lacks can_view_cost_price
  default_selling_price: number;
  mrp: number | null;
  available_quantity: number;
  stock_unit: string;
  minimum_stock: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  medicine_groups?: { id: string; name: string } | null;
}

export interface HospitalGroup {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Hospital {
  id: string;
  hospital_code: string;
  name: string;
  hospital_group_id: string;
  contact_person: string | null;
  address: string | null;
  city: string | null;
  pin_code: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  hospital_groups?: { id: string; name: string } | null;
  hospital_catalogues?: HospitalCatalogue | HospitalCatalogue[] | null;
}

export interface HospitalMedicinePrice {
  id: string;
  hospital_id: string;
  medicine_id: string;
  selling_price: number;
  effective_from: string | null;
  effective_to: string | null;
  is_active: boolean;
  created_at: string;
}

export interface HospitalGroupMedicinePrice {
  id: string;
  hospital_group_id: string;
  medicine_id: string;
  selling_price: number;
  effective_from: string | null;
  effective_to: string | null;
  is_active: boolean;
  created_at: string;
}

export type StockMovementType =
  | 'opening'
  | 'purchase'
  | 'adjustment_in'
  | 'adjustment_out'
  | 'damaged'
  | 'expired'
  | 'sold';

export interface StockMovement {
  id: string;
  medicine_id: string;
  movement_type: StockMovementType;
  quantity: number;
  quantity_delta: number;
  balance_after: number;
  reference: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  medicines?: { id: string; name: string; sku: string; stock_unit: string } | null;
  profiles?: { full_name: string } | null;
}

export interface HospitalCatalogue {
  id: string;
  hospital_id: string;
  public_token: string;
  custom_title: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type AvailabilityStatus =
  | 'auto'
  | 'in_stock'
  | 'low_stock'
  | 'out_of_stock'
  | 'on_request';

export interface CatalogueMedicine {
  id: string;
  hospital_id: string;
  medicine_id: string;
  is_visible: boolean;
  availability_status: AvailabilityStatus;
  updated_at: string;
}

export interface MedicinePriceHistory {
  id: string;
  medicine_id: string;
  hospital_id: string | null;
  hospital_group_id: string | null;
  price_type: 'default' | 'group' | 'hospital' | 'cost';
  old_price: number | null;
  new_price: number;
  changed_by: string | null;
  changed_at: string;
  medicines?: { name: string; sku: string } | null;
  hospitals?: { name: string; hospital_code: string } | null;
  hospital_groups?: { name: string } | null;
  profiles?: { full_name: string } | null;
}

export interface PublicCatalogueMedicine {
  id: string;
  name: string;
  generic_name: string | null;
  manufacturer: string | null;
  strength: string | null;
  dosage_form: string | null;
  pack_size: string | null;
  unit: string;
  group_id: string;
  group_name: string;
  selling_price: number;
  mrp: number | null;
  image_url: string | null;
  availability: 'in_stock' | 'low_stock' | 'out_of_stock' | 'on_request';
}

export interface PublicCataloguePayload {
  hospital: {
    name: string;
    city: string | null;
    group_name: string | null;
    custom_title: string | null;
    updated_at: string;
  };
  medicines: PublicCatalogueMedicine[];
}
