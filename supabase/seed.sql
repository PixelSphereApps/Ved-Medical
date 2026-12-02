-- Development-only sample seed data for Ved Medical Agency (Bhadohi, UP - 221409)
-- Do NOT run in production unless sample data is desired.

INSERT INTO public.medicine_groups (name, description) VALUES
  ('Antibiotics', 'Broad-spectrum and targeted antibacterial formulations'),
  ('Painkillers', 'Analgesics and antipyretics'),
  ('IV Fluids', 'Intravenous solutions and electrolytes'),
  ('Cardiac Medicines', 'Cardiovascular and antihypertensive therapies'),
  ('Diabetes Medicines', 'Oral hypoglycemics and insulin preparations'),
  ('Surgical Supplies', 'Sterile consumables, dressings, and syringes')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.hospital_groups (name, description) VALUES
  ('Government Hospitals', 'District & CHC public healthcare facilities'),
  ('Private Hospitals', 'Private acute and general hospitals'),
  ('Multispeciality Hospitals', 'Large multispeciality centres'),
  ('Clinics & Nursing Homes', 'Outpatient clinics and maternity/nursing homes')
ON CONFLICT (name) DO NOTHING;

-- Sample medicines
INSERT INTO public.medicines (
  sku, name, generic_name, manufacturer, medicine_group_id, strength, dosage_form,
  pack_size, unit, hsn_code, gst_rate, cost_price, default_selling_price, mrp,
  available_quantity, stock_unit, minimum_stock
)
SELECT
  'VMA-PCM-500', 'Paracetamol 500mg', 'Paracetamol IP', 'Cipla Ltd',
  id, '500 mg', 'Tablet', '10x10 Strips', 'Box', '30049099', 12.00, 8.50, 12.00, 18.00,
  450, 'Box', 50
FROM public.medicine_groups WHERE name = 'Painkillers'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO public.medicines (
  sku, name, generic_name, manufacturer, medicine_group_id, strength, dosage_form,
  pack_size, unit, hsn_code, gst_rate, cost_price, default_selling_price, mrp,
  available_quantity, stock_unit, minimum_stock
)
SELECT
  'VMA-AMX-625', 'Amoxycillin & Clavulanate 625', 'Amoxycillin 500mg + Clavulanic Acid 125mg', 'Sun Pharma',
  id, '625 mg', 'Tablet', '10x6 Strips', 'Box', '30041090', 12.00, 82.00, 110.00, 148.50,
  120, 'Box', 30
FROM public.medicine_groups WHERE name = 'Antibiotics'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO public.medicines (
  sku, name, generic_name, manufacturer, medicine_group_id, strength, dosage_form,
  pack_size, unit, hsn_code, gst_rate, cost_price, default_selling_price, mrp,
  available_quantity, stock_unit, minimum_stock
)
SELECT
  'VMA-NS-500', 'Normal Saline 0.9% IV', 'Sodium Chloride 0.9% w/v', 'Otsuka Pharma',
  id, '500 ml', 'IV Infusion', '500 ml Bottle', 'Bottle', '30049099', 12.00, 18.00, 26.00, 38.00,
  25, 'Bottle', 60
FROM public.medicine_groups WHERE name = 'IV Fluids'
ON CONFLICT (sku) DO NOTHING;

-- Sample hospitals
INSERT INTO public.hospitals (hospital_code, name, hospital_group_id, contact_person, address, city, pin_code, phone)
SELECT
  'CITY001', 'City Hospital Bhadohi', id, 'Dr. R. K. Verma', 'Station Road', 'Bhadohi', '221409', '+91 98390 11223'
FROM public.hospital_groups WHERE name = 'Private Hospitals'
ON CONFLICT (hospital_code) DO NOTHING;

INSERT INTO public.hospitals (hospital_code, name, hospital_group_id, contact_person, address, city, pin_code, phone)
SELECT
  'GOV001', 'District Hospital Gyanpur', id, 'CMO Office', 'Gyanpur Road', 'Bhadohi', '221304', '+91 94152 33445'
FROM public.hospital_groups WHERE name = 'Government Hospitals'
ON CONFLICT (hospital_code) DO NOTHING;

-- Sample hospital catalogues
INSERT INTO public.hospital_catalogues (hospital_id, public_token, custom_title, is_active)
SELECT id, 'vma_city001_demo_token_9x2k', 'City Hospital Approved Rate List', true
FROM public.hospitals WHERE hospital_code = 'CITY001'
ON CONFLICT (hospital_id) DO NOTHING;

INSERT INTO public.hospital_catalogues (hospital_id, public_token, custom_title, is_active)
SELECT id, 'vma_gov001_demo_token_4m7p', 'District Hospital Institutional Catalogue', true
FROM public.hospitals WHERE hospital_code = 'GOV001'
ON CONFLICT (hospital_id) DO NOTHING;
