import fs from 'node:fs';
import path from 'node:path';
import type {
  Profile,
  MedicineGroup,
  Medicine,
  HospitalGroup,
  Hospital,
  HospitalMedicinePrice,
  HospitalGroupMedicinePrice,
  StockMovement,
  HospitalCatalogue,
  CatalogueMedicine,
  MedicinePriceHistory,
} from '@/types/database';

export interface LocalDbState {
  profiles: Profile[];
  medicine_groups: MedicineGroup[];
  medicines: Medicine[];
  hospital_groups: HospitalGroup[];
  hospitals: Hospital[];
  hospital_medicine_prices: HospitalMedicinePrice[];
  hospital_group_medicine_prices: HospitalGroupMedicinePrice[];
  stock_movements: StockMovement[];
  hospital_catalogues: HospitalCatalogue[];
  catalogue_medicines: CatalogueMedicine[];
  medicine_price_history: MedicinePriceHistory[];
  audit_logs: Array<{
    id: string;
    user_id: string | null;
    action: string;
    entity_type: string;
    entity_id: string | null;
    details: unknown;
    created_at: string;
  }>;
}

const DB_FILE = path.join(process.cwd(), '.local-db.json');

function createSeedState(): LocalDbState {
  const now = new Date().toISOString();
  const adminId = '00000000-0000-4000-8000-000000000001';
  const empId = '00000000-0000-4000-8000-000000000002';

  const mgAntibiotics = '10000000-0000-4000-8000-000000000001';
  const mgPain = '10000000-0000-4000-8000-000000000002';
  const mgIv = '10000000-0000-4000-8000-000000000003';
  const mgCardiac = '10000000-0000-4000-8000-000000000004';

  const hgGovt = '20000000-0000-4000-8000-000000000001';
  const hgPrivate = '20000000-0000-4000-8000-000000000002';

  const medPcm = '30000000-0000-4000-8000-000000000001';
  const medAmx = '30000000-0000-4000-8000-000000000002';
  const medNs = '30000000-0000-4000-8000-000000000003';
  const medAtor = '30000000-0000-4000-8000-000000000004';

  const hospCity = '40000000-0000-4000-8000-000000000001';
  const hospGov = '40000000-0000-4000-8000-000000000002';

  return {
    profiles: [
      {
        id: adminId,
        full_name: 'Agency Owner (Admin)',
        email: 'admin@medicinesphere.app',
        role: 'owner_admin',
        permissions: {
          can_view_cost_price: true,
          can_manage_medicines: true,
          can_manage_stock: true,
          can_manage_hospitals: true,
          can_manage_pricing: true,
          can_manage_qr: true,
          can_import_bulk: true,
          can_view_reports: true,
        },
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: empId,
        full_name: 'Staff Member',
        email: 'staff@medicinesphere.app',
        role: 'employee',
        permissions: {
          can_view_cost_price: false,
          can_manage_medicines: true,
          can_manage_stock: true,
          can_manage_hospitals: false,
          can_manage_pricing: false,
          can_manage_qr: false,
          can_import_bulk: false,
          can_view_reports: true,
        },
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ],
    medicine_groups: [
      { id: mgAntibiotics, name: 'Antibiotics', description: 'Broad-spectrum antibacterial formulations', parent_group_id: null, is_active: true, created_at: now },
      { id: mgPain, name: 'Painkillers', description: 'Analgesics and antipyretics', parent_group_id: null, is_active: true, created_at: now },
      { id: mgIv, name: 'IV Fluids', description: 'Intravenous solutions and electrolytes', parent_group_id: null, is_active: true, created_at: now },
      { id: mgCardiac, name: 'Cardiac Medicines', description: 'Cardiovascular & lipid-lowering therapies', parent_group_id: null, is_active: true, created_at: now },
    ],
    medicines: [
      {
        id: medPcm,
        sku: 'VMA-PCM-500',
        name: 'Paracetamol 500mg',
        generic_name: 'Paracetamol IP',
        manufacturer: 'Cipla Ltd',
        medicine_group_id: mgPain,
        strength: '500 mg',
        dosage_form: 'Tablet',
        pack_size: '10x10 Strips',
        unit: 'Box',
        hsn_code: '30049099',
        gst_rate: 12,
        barcode: null,
        description: 'Standard antipyretic & analgesic tablets',
        image_url: null,
        cost_price: 8.5,
        default_selling_price: 12.0,
        mrp: 18.0,
        available_quantity: 450,
        stock_unit: 'Box',
        minimum_stock: 50,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: medAmx,
        sku: 'VMA-AMX-625',
        name: 'Amoxycillin & Clavulanate 625',
        generic_name: 'Amoxycillin 500mg + Clavulanic Acid 125mg',
        manufacturer: 'Sun Pharma',
        medicine_group_id: mgAntibiotics,
        strength: '625 mg',
        dosage_form: 'Tablet',
        pack_size: '10x6 Strips',
        unit: 'Box',
        hsn_code: '30041090',
        gst_rate: 12,
        barcode: null,
        description: null,
        image_url: null,
        cost_price: 82.0,
        default_selling_price: 110.0,
        mrp: 148.5,
        available_quantity: 120,
        stock_unit: 'Box',
        minimum_stock: 30,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: medNs,
        sku: 'VMA-NS-500',
        name: 'Normal Saline 0.9% IV',
        generic_name: 'Sodium Chloride 0.9% w/v',
        manufacturer: 'Otsuka Pharma',
        medicine_group_id: mgIv,
        strength: '500 ml',
        dosage_form: 'IV Infusion',
        pack_size: '500 ml Bottle',
        unit: 'Bottle',
        hsn_code: '30049099',
        gst_rate: 12,
        barcode: null,
        description: null,
        image_url: null,
        cost_price: 18.0,
        default_selling_price: 26.0,
        mrp: 38.0,
        available_quantity: 25,
        stock_unit: 'Bottle',
        minimum_stock: 60,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: medAtor,
        sku: 'VMA-ATR-10',
        name: 'Atorvastatin 10mg',
        generic_name: 'Atorvastatin IP',
        manufacturer: 'Dr. Reddy’s',
        medicine_group_id: mgCardiac,
        strength: '10 mg',
        dosage_form: 'Tablet',
        pack_size: '10x15 Strips',
        unit: 'Box',
        hsn_code: '30049099',
        gst_rate: 12,
        barcode: null,
        description: null,
        image_url: null,
        cost_price: 38.0,
        default_selling_price: 54.0,
        mrp: 79.0,
        available_quantity: 0,
        stock_unit: 'Box',
        minimum_stock: 25,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ],
    hospital_groups: [
      { id: hgGovt, name: 'Government Hospitals', description: 'District & CHC public healthcare facilities', is_active: true, created_at: now },
      { id: hgPrivate, name: 'Private Hospitals', description: 'Private acute and general hospitals', is_active: true, created_at: now },
    ],
    hospitals: [
      {
        id: hospCity,
        hospital_code: 'CITY001',
        name: 'City Care Hospital',
        hospital_group_id: hgPrivate,
        contact_person: 'Dr. R. K. Verma',
        address: 'Station Road',
        city: 'New Delhi',
        pin_code: '110001',
        phone: '+91 98390 11223',
        email: 'procurement@citycarehospital.in',
        notes: 'Net 15 days institutional account',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: hospGov,
        hospital_code: 'GOV001',
        name: 'District General Hospital',
        hospital_group_id: hgGovt,
        contact_person: 'CMO Office',
        address: 'Civil Lines',
        city: 'New Delhi',
        pin_code: '110002',
        phone: '+91 94152 33445',
        email: null,
        notes: null,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ],
    hospital_group_medicine_prices: [
      { id: '50000000-0000-4000-8000-000000000001', hospital_group_id: hgPrivate, medicine_id: medPcm, selling_price: 11.5, effective_from: null, effective_to: null, is_active: true, created_at: now },
      { id: '50000000-0000-4000-8000-000000000002', hospital_group_id: hgGovt, medicine_id: medPcm, selling_price: 11.0, effective_from: null, effective_to: null, is_active: true, created_at: now },
    ],
    hospital_medicine_prices: [
      { id: '60000000-0000-4000-8000-000000000001', hospital_id: hospCity, medicine_id: medPcm, selling_price: 10.5, effective_from: null, effective_to: null, is_active: true, created_at: now },
    ],
    stock_movements: [
      { id: '70000000-0000-4000-8000-000000000001', medicine_id: medPcm, movement_type: 'opening', quantity: 450, quantity_delta: 450, balance_after: 450, reference: 'OPENING', notes: 'Initial stock', created_by: adminId, created_at: now },
      { id: '70000000-0000-4000-8000-000000000002', medicine_id: medNs, movement_type: 'purchase', quantity: 25, quantity_delta: 25, balance_after: 25, reference: 'PO-2026-01', notes: 'Otsuka batch', created_by: adminId, created_at: now },
    ],
    hospital_catalogues: [
      { id: '80000000-0000-4000-8000-000000000001', hospital_id: hospCity, public_token: 'vma_city001_demo_token_9x2k', custom_title: 'City Hospital Approved Rate List', is_active: true, created_at: now, updated_at: now },
      { id: '80000000-0000-4000-8000-000000000002', hospital_id: hospGov, public_token: 'vma_gov001_demo_token_4m7p', custom_title: 'District Hospital Institutional Catalogue', is_active: true, created_at: now, updated_at: now },
    ],
    catalogue_medicines: [],
    medicine_price_history: [
      { id: '90000000-0000-4000-8000-000000000001', medicine_id: medPcm, hospital_id: hospCity, hospital_group_id: null, price_type: 'hospital', old_price: 11.5, new_price: 10.5, changed_by: adminId, changed_at: now },
    ],
    audit_logs: [],
  };
}

export function readLocalDb(): LocalDbState {
  if (!fs.existsSync(DB_FILE)) {
    const seed = createSeedState();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  return JSON.parse(raw) as LocalDbState;
}

export function writeLocalDb(state: LocalDbState): void {
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf8');
}

function isEffective(from: string | null, to: string | null): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (from && from > today) return false;
  if (to && to < today) return false;
  return true;
}

export function resolveLocalMedicinePrice(
  db: LocalDbState,
  hospitalId: string,
  medicineId: string
): number {
  const hospPrice = db.hospital_medicine_prices.find(
    (p) =>
      p.hospital_id === hospitalId &&
      p.medicine_id === medicineId &&
      p.is_active &&
      isEffective(p.effective_from, p.effective_to)
  );
  if (hospPrice) return Number(hospPrice.selling_price);

  const hosp = db.hospitals.find((h) => h.id === hospitalId);
  if (hosp) {
    const groupPrice = db.hospital_group_medicine_prices.find(
      (p) =>
        p.hospital_group_id === hosp.hospital_group_id &&
        p.medicine_id === medicineId &&
        p.is_active &&
        isEffective(p.effective_from, p.effective_to)
    );
    if (groupPrice) return Number(groupPrice.selling_price);
  }

  const med = db.medicines.find((m) => m.id === medicineId);
  return Number(med?.default_selling_price ?? 0);
}

export function executeLocalRpc(
  fnName: string,
  args: Record<string, unknown>,
  userId?: string | null
): { data: unknown; error: { message: string } | null } {
  const db = readLocalDb();

  if (fnName === 'get_public_catalogue') {
    const token = String(args.p_token ?? '').trim();
    const cat = db.hospital_catalogues.find(
      (c) => c.public_token === token && c.is_active
    );
    if (!cat) return { data: null, error: null };

    const hosp = db.hospitals.find((h) => h.id === cat.hospital_id && h.is_active);
    if (!hosp) return { data: null, error: null };

    const hGroup = db.hospital_groups.find((g) => g.id === hosp.hospital_group_id);

    const medicines = db.medicines
      .filter((m) => m.is_active)
      .map((m) => {
        const mg = db.medicine_groups.find((g) => g.id === m.medicine_group_id && g.is_active);
        if (!mg) return null;
        const ctrl = db.catalogue_medicines.find(
          (cm) => cm.hospital_id === hosp.id && cm.medicine_id === m.id
        );
        if (ctrl && !ctrl.is_visible) return null;

        let availability: string = 'in_stock';
        if (ctrl && ctrl.availability_status !== 'auto') {
          availability = ctrl.availability_status;
        } else if (Number(m.available_quantity) <= 0) {
          availability = 'out_of_stock';
        } else if (Number(m.available_quantity) <= Number(m.minimum_stock)) {
          availability = 'low_stock';
        }

        return {
          id: m.id,
          name: m.name,
          generic_name: m.generic_name,
          manufacturer: m.manufacturer,
          strength: m.strength,
          dosage_form: m.dosage_form,
          pack_size: m.pack_size,
          unit: m.unit,
          group_id: mg.id,
          group_name: mg.name,
          selling_price: resolveLocalMedicinePrice(db, hosp.id, m.id),
          mrp: m.mrp,
          image_url: m.image_url,
          availability,
        };
      })
      .filter(Boolean)
      .sort((a, b) => (a!.name > b!.name ? 1 : -1));

    return {
      data: {
        hospital: {
          name: hosp.name,
          city: hosp.city,
          group_name: hGroup?.name ?? null,
          custom_title: cat.custom_title,
          updated_at: cat.updated_at > hosp.updated_at ? cat.updated_at : hosp.updated_at,
        },
        medicines,
      },
      error: null,
    };
  }

  if (fnName === 'record_stock_movement') {
    const medId = String(args.p_medicine_id);
    const mType = String(args.p_movement_type);
    const qty = Number(args.p_quantity);
    if (!qty || qty <= 0) {
      return { data: null, error: { message: 'Quantity must be greater than zero' } };
    }
    const med = db.medicines.find((m) => m.id === medId);
    if (!med) {
      return { data: null, error: { message: 'Medicine not found' } };
    }

    const isPositive = ['opening', 'purchase', 'adjustment_in'].includes(mType);
    const delta = isPositive ? qty : -qty;
    const nextBal = Number(med.available_quantity) + delta;
    if (nextBal < 0) {
      return {
        data: null,
        error: { message: `Insufficient stock: available is ${med.available_quantity}` },
      };
    }

    med.available_quantity = nextBal;
    med.updated_at = new Date().toISOString();

    const movement: StockMovement = {
      id: crypto.randomUUID(),
      medicine_id: medId,
      movement_type: mType as StockMovement['movement_type'],
      quantity: qty,
      quantity_delta: delta,
      balance_after: nextBal,
      reference: (args.p_reference as string | null) ?? null,
      notes: (args.p_notes as string | null) ?? null,
      created_by: userId ?? db.profiles[0]?.id ?? null,
      created_at: new Date().toISOString(),
    };

    db.stock_movements.unshift(movement);
    writeLocalDb(db);
    return { data: movement, error: null };
  }

  return { data: null, error: { message: `Unknown RPC: ${fnName}` } };
}
