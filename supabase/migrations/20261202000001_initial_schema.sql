-- Medicine Sphere by Pixel Sphere – Initial PostgreSQL Schema, RLS Policies, and RPCs
-- All monetary values use NUMERIC(12, 2); never floating-point types.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. PROFILES & PERMISSIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'employee' CHECK (role IN ('owner_admin', 'employee')),
  permissions JSONB NOT NULL DEFAULT '{
    "can_view_cost_price": false,
    "can_manage_medicines": false,
    "can_manage_stock": false,
    "can_manage_hospitals": false,
    "can_manage_pricing": false,
    "can_manage_qr": false,
    "can_import_bulk": false,
    "can_view_reports": false
  }'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. MEDICINE GROUPS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.medicine_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  parent_group_id UUID REFERENCES public.medicine_groups(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. MEDICINES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.medicines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  generic_name TEXT,
  manufacturer TEXT,
  medicine_group_id UUID NOT NULL REFERENCES public.medicine_groups(id) ON DELETE RESTRICT,
  strength TEXT,
  dosage_form TEXT,
  pack_size TEXT,
  unit TEXT NOT NULL DEFAULT 'Strip',
  hsn_code TEXT,
  gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 12.00 CHECK (gst_rate >= 0 AND gst_rate <= 100),
  barcode TEXT,
  description TEXT,
  image_url TEXT,
  cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (cost_price >= 0),
  default_selling_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (default_selling_price >= 0),
  mrp NUMERIC(12, 2) CHECK (mrp IS NULL OR mrp >= 0),
  available_quantity NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (available_quantity >= 0),
  stock_unit TEXT NOT NULL DEFAULT 'Units',
  minimum_stock NUMERIC(12, 2) NOT NULL DEFAULT 10.00 CHECK (minimum_stock >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_medicines_group ON public.medicines(medicine_group_id);
CREATE INDEX IF NOT EXISTS idx_medicines_name ON public.medicines(name);
CREATE INDEX IF NOT EXISTS idx_medicines_active ON public.medicines(is_active);

-- ============================================================================
-- 4. HOSPITAL GROUPS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.hospital_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. HOSPITALS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.hospitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  hospital_group_id UUID NOT NULL REFERENCES public.hospital_groups(id) ON DELETE RESTRICT,
  contact_person TEXT,
  address TEXT,
  city TEXT,
  pin_code TEXT,
  phone TEXT,
  email TEXT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hospitals_group ON public.hospitals(hospital_group_id);
CREATE INDEX IF NOT EXISTS idx_hospitals_active ON public.hospitals(is_active);

-- ============================================================================
-- 6. HOSPITAL-SPECIFIC MEDICINE PRICES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.hospital_medicine_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  medicine_id UUID NOT NULL REFERENCES public.medicines(id) ON DELETE CASCADE,
  selling_price NUMERIC(12, 2) NOT NULL CHECK (selling_price >= 0),
  effective_from DATE,
  effective_to DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (effective_to IS NULL OR effective_from IS NULL OR effective_to >= effective_from)
);

CREATE INDEX IF NOT EXISTS idx_hmp_lookup
  ON public.hospital_medicine_prices(hospital_id, medicine_id, is_active);

-- ============================================================================
-- 7. HOSPITAL-GROUP-SPECIFIC MEDICINE PRICES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.hospital_group_medicine_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_group_id UUID NOT NULL REFERENCES public.hospital_groups(id) ON DELETE CASCADE,
  medicine_id UUID NOT NULL REFERENCES public.medicines(id) ON DELETE CASCADE,
  selling_price NUMERIC(12, 2) NOT NULL CHECK (selling_price >= 0),
  effective_from DATE,
  effective_to DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (effective_to IS NULL OR effective_from IS NULL OR effective_to >= effective_from)
);

CREATE INDEX IF NOT EXISTS idx_hgmp_lookup
  ON public.hospital_group_medicine_prices(hospital_group_id, medicine_id, is_active);

-- ============================================================================
-- 8. STOCK MOVEMENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id UUID NOT NULL REFERENCES public.medicines(id) ON DELETE RESTRICT,
  movement_type TEXT NOT NULL CHECK (
    movement_type IN ('opening', 'purchase', 'adjustment_in', 'adjustment_out', 'damaged', 'expired', 'sold')
  ),
  quantity NUMERIC(12, 2) NOT NULL CHECK (quantity > 0),
  quantity_delta NUMERIC(12, 2) NOT NULL,
  balance_after NUMERIC(12, 2) NOT NULL CHECK (balance_after >= 0),
  reference TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stock_movements_medicine ON public.stock_movements(medicine_id, created_at DESC);

-- ============================================================================
-- 9. HOSPITAL CATALOGUES (QR LINKS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.hospital_catalogues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id UUID NOT NULL UNIQUE REFERENCES public.hospitals(id) ON DELETE CASCADE,
  public_token TEXT NOT NULL UNIQUE,
  custom_title TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hospital_catalogues_token ON public.hospital_catalogues(public_token);

-- ============================================================================
-- 10. CATALOGUE MEDICINES (PER-HOSPITAL VISIBILITY & AVAILABILITY)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.catalogue_medicines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  medicine_id UUID NOT NULL REFERENCES public.medicines(id) ON DELETE CASCADE,
  is_visible BOOLEAN NOT NULL DEFAULT true,
  availability_status TEXT NOT NULL DEFAULT 'auto' CHECK (
    availability_status IN ('auto', 'in_stock', 'low_stock', 'out_of_stock', 'on_request')
  ),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (hospital_id, medicine_id)
);

-- ============================================================================
-- 11. MEDICINE PRICE HISTORY
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.medicine_price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id UUID NOT NULL REFERENCES public.medicines(id) ON DELETE CASCADE,
  hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL,
  hospital_group_id UUID REFERENCES public.hospital_groups(id) ON DELETE SET NULL,
  price_type TEXT NOT NULL DEFAULT 'default' CHECK (price_type IN ('default', 'group', 'hospital', 'cost')),
  old_price NUMERIC(12, 2),
  new_price NUMERIC(12, 2) NOT NULL CHECK (new_price >= 0),
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_price_history_medicine ON public.medicine_price_history(medicine_id, changed_at DESC);

-- ============================================================================
-- 12. AUDIT LOGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- ============================================================================
-- HELPER FUNCTIONS & TRIGGERS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_medicines_updated_at BEFORE UPDATE ON public.medicines
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_hospitals_updated_at BEFORE UPDATE ON public.hospitals
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_hospital_catalogues_updated_at BEFORE UPDATE ON public.hospital_catalogues
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Auto-create profile when a new auth user signs up.
-- The very first user in an empty system is promoted to owner_admin.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
  v_role TEXT;
BEGIN
  SELECT COUNT(*) INTO v_count FROM public.profiles;
  v_role := CASE WHEN v_count = 0 THEN 'owner_admin' ELSE 'employee' END;

  INSERT INTO public.profiles (id, full_name, email, role, permissions)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    v_role,
    CASE
      WHEN v_role = 'owner_admin' THEN '{
        "can_view_cost_price": true,
        "can_manage_medicines": true,
        "can_manage_stock": true,
        "can_manage_hospitals": true,
        "can_manage_pricing": true,
        "can_manage_qr": true,
        "can_import_bulk": true,
        "can_view_reports": true
      }'::jsonb
      ELSE '{
        "can_view_cost_price": false,
        "can_manage_medicines": true,
        "can_manage_stock": true,
        "can_manage_hospitals": false,
        "can_manage_pricing": false,
        "can_manage_qr": false,
        "can_import_bulk": false,
        "can_view_reports": true
      }'::jsonb
    END
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Role & permission checks for RLS
CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_owner_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_active = true AND role = 'owner_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission(p_perm TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = true
      AND (
        role = 'owner_admin'
        OR COALESCE((permissions->>p_perm)::boolean, false) = true
      )
  );
$$;

-- ============================================================================
-- ATOMIC STOCK MOVEMENT RPC
-- ============================================================================
CREATE OR REPLACE FUNCTION public.record_stock_movement(
  p_medicine_id UUID,
  p_movement_type TEXT,
  p_quantity NUMERIC,
  p_reference TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS public.stock_movements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_med public.medicines;
  v_delta NUMERIC(12, 2);
  v_new_qty NUMERIC(12, 2);
  v_movement public.stock_movements;
BEGIN
  IF NOT public.has_permission('can_manage_stock') THEN
    RAISE EXCEPTION 'Permission denied: cannot manage stock';
  END IF;

  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Quantity must be greater than zero';
  END IF;

  SELECT * INTO v_med
  FROM public.medicines
  WHERE id = p_medicine_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Medicine not found';
  END IF;

  IF p_movement_type IN ('opening', 'purchase', 'adjustment_in') THEN
    v_delta := p_quantity;
  ELSIF p_movement_type IN ('adjustment_out', 'damaged', 'expired', 'sold') THEN
    v_delta := -p_quantity;
  ELSE
    RAISE EXCEPTION 'Invalid movement type: %', p_movement_type;
  END IF;

  v_new_qty := v_med.available_quantity + v_delta;
  IF v_new_qty < 0 THEN
    RAISE EXCEPTION 'Insufficient stock: available is %, attempted change is %', v_med.available_quantity, v_delta;
  END IF;

  UPDATE public.medicines
  SET available_quantity = v_new_qty
  WHERE id = p_medicine_id;

  INSERT INTO public.stock_movements (
    medicine_id, movement_type, quantity, quantity_delta, balance_after, reference, notes, created_by
  )
  VALUES (
    p_medicine_id, p_movement_type, p_quantity, v_delta, v_new_qty, p_reference, p_notes, auth.uid()
  )
  RETURNING * INTO v_movement;

  INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
  VALUES (
    auth.uid(),
    'stock_movement',
    'medicine',
    p_medicine_id::text,
    jsonb_build_object(
      'movement_type', p_movement_type,
      'quantity', p_quantity,
      'delta', v_delta,
      'balance_after', v_new_qty,
      'reference', p_reference
    )
  );

  RETURN v_movement;
END;
$$;

-- ============================================================================
-- PRICE PRECEDENCE RESOLUTION FUNCTION
-- Individual Hospital Price > Hospital Group Price > Default Selling Price
-- ============================================================================
CREATE OR REPLACE FUNCTION public.resolve_medicine_price(
  p_hospital_id UUID,
  p_medicine_id UUID
)
RETURNS NUMERIC(12, 2)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_price NUMERIC(12, 2);
  v_group_id UUID;
BEGIN
  -- 1. Individual hospital-specific price
  SELECT hmp.selling_price INTO v_price
  FROM public.hospital_medicine_prices hmp
  WHERE hmp.hospital_id = p_hospital_id
    AND hmp.medicine_id = p_medicine_id
    AND hmp.is_active = true
    AND (hmp.effective_from IS NULL OR hmp.effective_from <= CURRENT_DATE)
    AND (hmp.effective_to IS NULL OR hmp.effective_to >= CURRENT_DATE)
  ORDER BY hmp.created_at DESC
  LIMIT 1;

  IF v_price IS NOT NULL THEN
    RETURN v_price;
  END IF;

  -- 2. Hospital-group-specific price
  SELECT h.hospital_group_id INTO v_group_id
  FROM public.hospitals h
  WHERE h.id = p_hospital_id;

  IF v_group_id IS NOT NULL THEN
    SELECT hgmp.selling_price INTO v_price
    FROM public.hospital_group_medicine_prices hgmp
    WHERE hgmp.hospital_group_id = v_group_id
      AND hgmp.medicine_id = p_medicine_id
      AND hgmp.is_active = true
      AND (hgmp.effective_from IS NULL OR hgmp.effective_from <= CURRENT_DATE)
      AND (hgmp.effective_to IS NULL OR hgmp.effective_to >= CURRENT_DATE)
    ORDER BY hgmp.created_at DESC
    LIMIT 1;

    IF v_price IS NOT NULL THEN
      RETURN v_price;
    END IF;
  END IF;

  -- 3. Default selling price
  SELECT m.default_selling_price INTO v_price
  FROM public.medicines m
  WHERE m.id = p_medicine_id;

  RETURN COALESCE(v_price, 0.00);
END;
$$;

-- ============================================================================
-- PUBLIC CATALOGUE RPC (SAFE WHITELISTED FIELDS ONLY)
-- Never exposes cost_price, profit_margin, internal stock counts, or notes.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_public_catalogue(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cat public.hospital_catalogues;
  v_hosp public.hospitals;
  v_group_name TEXT;
  v_items JSONB;
BEGIN
  IF p_token IS NULL OR length(trim(p_token)) < 8 THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_cat
  FROM public.hospital_catalogues
  WHERE public_token = p_token AND is_active = true;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_hosp
  FROM public.hospitals
  WHERE id = v_cat.hospital_id AND is_active = true;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT hg.name INTO v_group_name
  FROM public.hospital_groups hg
  WHERE hg.id = v_hosp.hospital_group_id;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', m.id,
        'name', m.name,
        'generic_name', m.generic_name,
        'manufacturer', m.manufacturer,
        'strength', m.strength,
        'dosage_form', m.dosage_form,
        'pack_size', m.pack_size,
        'unit', m.unit,
        'group_id', mg.id,
        'group_name', mg.name,
        'selling_price', public.resolve_medicine_price(v_hosp.id, m.id),
        'mrp', m.mrp,
        'image_url', m.image_url,
        'availability', CASE
          WHEN cm.availability_status IS NOT NULL AND cm.availability_status <> 'auto'
            THEN cm.availability_status
          WHEN m.available_quantity <= 0 THEN 'out_of_stock'
          WHEN m.available_quantity <= m.minimum_stock THEN 'low_stock'
          ELSE 'in_stock'
        END
      )
      ORDER BY m.name ASC
    ),
    '[]'::jsonb
  ) INTO v_items
  FROM public.medicines m
  INNER JOIN public.medicine_groups mg ON mg.id = m.medicine_group_id
  LEFT JOIN public.catalogue_medicines cm
    ON cm.medicine_id = m.id AND cm.hospital_id = v_hosp.id
  WHERE m.is_active = true
    AND mg.is_active = true
    AND COALESCE(cm.is_visible, true) = true;

  RETURN jsonb_build_object(
    'hospital', jsonb_build_object(
      'name', v_hosp.name,
      'city', v_hosp.city,
      'group_name', v_group_name,
      'custom_title', v_cat.custom_title,
      'updated_at', GREATEST(v_cat.updated_at, v_hosp.updated_at)
    ),
    'medicines', v_items
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_catalogue(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_catalogue(TEXT) TO anon, authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicine_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospital_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospital_medicine_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospital_group_medicine_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospital_catalogues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalogue_medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicine_price_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Profiles: staff can read own profile; owner_admin can read/manage all profiles
CREATE POLICY profiles_select ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_owner_admin());

CREATE POLICY profiles_update_admin ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.is_owner_admin())
  WITH CHECK (public.is_owner_admin());

-- Medicine Groups
CREATE POLICY mg_select ON public.medicine_groups
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY mg_write ON public.medicine_groups
  FOR ALL TO authenticated
  USING (public.has_permission('can_manage_medicines'))
  WITH CHECK (public.has_permission('can_manage_medicines'));

-- Medicines
CREATE POLICY med_select ON public.medicines
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY med_insert ON public.medicines
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission('can_manage_medicines') OR public.has_permission('can_import_bulk'));
CREATE POLICY med_update ON public.medicines
  FOR UPDATE TO authenticated
  USING (public.has_permission('can_manage_medicines') OR public.has_permission('can_manage_pricing'))
  WITH CHECK (public.has_permission('can_manage_medicines') OR public.has_permission('can_manage_pricing'));
CREATE POLICY med_delete ON public.medicines
  FOR DELETE TO authenticated
  USING (public.is_owner_admin());

-- Hospital Groups
CREATE POLICY hg_select ON public.hospital_groups
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY hg_write ON public.hospital_groups
  FOR ALL TO authenticated
  USING (public.has_permission('can_manage_hospitals'))
  WITH CHECK (public.has_permission('can_manage_hospitals'));

-- Hospitals
CREATE POLICY hosp_select ON public.hospitals
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY hosp_write ON public.hospitals
  FOR ALL TO authenticated
  USING (public.has_permission('can_manage_hospitals'))
  WITH CHECK (public.has_permission('can_manage_hospitals'));

-- Hospital Medicine Prices
CREATE POLICY hmp_select ON public.hospital_medicine_prices
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY hmp_write ON public.hospital_medicine_prices
  FOR ALL TO authenticated
  USING (public.has_permission('can_manage_pricing'))
  WITH CHECK (public.has_permission('can_manage_pricing'));

-- Hospital Group Medicine Prices
CREATE POLICY hgmp_select ON public.hospital_group_medicine_prices
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY hgmp_write ON public.hospital_group_medicine_prices
  FOR ALL TO authenticated
  USING (public.has_permission('can_manage_pricing'))
  WITH CHECK (public.has_permission('can_manage_pricing'));

-- Stock Movements (insert only via record_stock_movement RPC)
CREATE POLICY sm_select ON public.stock_movements
  FOR SELECT TO authenticated USING (public.is_active_staff());

-- Hospital Catalogues
CREATE POLICY hc_select ON public.hospital_catalogues
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY hc_write ON public.hospital_catalogues
  FOR ALL TO authenticated
  USING (public.has_permission('can_manage_qr') OR public.has_permission('can_manage_hospitals'))
  WITH CHECK (public.has_permission('can_manage_qr') OR public.has_permission('can_manage_hospitals'));

-- Catalogue Medicines
CREATE POLICY cm_select ON public.catalogue_medicines
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY cm_write ON public.catalogue_medicines
  FOR ALL TO authenticated
  USING (public.has_permission('can_manage_qr') OR public.has_permission('can_manage_hospitals'))
  WITH CHECK (public.has_permission('can_manage_qr') OR public.has_permission('can_manage_hospitals'));

-- Price History
CREATE POLICY mph_select ON public.medicine_price_history
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY mph_insert ON public.medicine_price_history
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission('can_manage_pricing') OR public.has_permission('can_manage_medicines'));

-- Audit Logs
CREATE POLICY al_select ON public.audit_logs
  FOR SELECT TO authenticated USING (public.is_owner_admin());
CREATE POLICY al_insert ON public.audit_logs
  FOR INSERT TO authenticated WITH CHECK (public.is_active_staff());
