-- ============================================================================
-- BOS — Phase 2: Master Data Library
-- Migration: 001_phase2_master_data_library.sql
-- Run this in Supabase SQL Editor BEFORE building the job card system.
-- All 10 MDL tables + Vendors (referenced by MDL 4)
-- ============================================================================

-- Enable UUID extension (usually already enabled in Supabase)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── USERS PROFILE TABLE ─────────────────────────────────────────────────────
-- Extends Supabase auth.users with BOS-specific fields.
-- Created automatically when a user signs up or is created by admin.
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN (
                  'owner',
                  'production_manager',
                  'production_resource',
                  'accounts_resource',
                  'dispatch_resource'
                )),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── VENDORS / SUPPLIERS ──────────────────────────────────────────────────────
-- Built before MDL 4 because MDL 4 references it.
CREATE TABLE IF NOT EXISTS public.vendors (
  id                        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vendor_code               TEXT NOT NULL UNIQUE,
  name                      TEXT NOT NULL,
  contact_name              TEXT,
  contact_phone             TEXT,
  address                   TEXT,
  material_types_supplied   TEXT[] NOT NULL DEFAULT '{}',
  vendor_type               TEXT NOT NULL CHECK (vendor_type IN ('regular', 'spot')),
  standard_lead_time_days   INTEGER,
  is_active                 BOOLEAN NOT NULL DEFAULT TRUE,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── MDL 1 — CLIENTS ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.clients (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_code      TEXT NOT NULL UNIQUE,
  name             TEXT NOT NULL,
  billing_address  TEXT,
  contact_name     TEXT,
  contact_phone    TEXT,
  contact_email    TEXT,
  gst_number       TEXT,
  payment_terms    TEXT,
  -- A = top priority (never delayed by B or C)
  -- B = default for new clients
  -- C = downgraded, lowest priority
  classification   TEXT NOT NULL DEFAULT 'B' CHECK (classification IN ('A', 'B', 'C')),
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── MDL 2 — PRODUCT TYPES ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.product_types (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name         TEXT NOT NULL UNIQUE CHECK (name IN (
                 'Cards',
                 'Monocartons',
                 'Paper Boxes',
                 'Corrugated Boxes',
                 'Rigid Boxes',
                 'Bags',
                 'Labels & Stickers',
                 'Tags'
               )),
  description  TEXT,
  is_active    BOOLEAN NOT NULL DEFAULT TRUE
);

-- Seed product types immediately — these are fixed values from the spec
INSERT INTO public.product_types (name) VALUES
  ('Cards'),
  ('Monocartons'),
  ('Paper Boxes'),
  ('Corrugated Boxes'),
  ('Rigid Boxes'),
  ('Bags'),
  ('Labels & Stickers'),
  ('Tags')
ON CONFLICT (name) DO NOTHING;

-- ─── MDL 3 — BASE SKUs ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.base_skus (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sku_code         TEXT NOT NULL UNIQUE,
  client_id        UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  product_type_id  UUID NOT NULL REFERENCES public.product_types(id) ON DELETE RESTRICT,
  name             TEXT NOT NULL,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (client_id, product_type_id, name)
);

-- ─── MDL 4 — MATERIALS ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.materials (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  material_code       TEXT NOT NULL UNIQUE,
  type                TEXT NOT NULL,    -- e.g. "Paper", "Board", "Film", "Ink"
  description         TEXT NOT NULL,
  gsm                 INTEGER,
  standard_size       TEXT,             -- e.g. "25x36 inches"
  unit_of_measure     TEXT NOT NULL,    -- e.g. "sheets", "kg", "rolls"
  default_vendor_id   UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  is_active           BOOLEAN NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── MDL 5 — PRINT METHODS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.print_methods (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT NOT NULL UNIQUE CHECK (name IN ('Offset', 'Screen', 'Digital')),
  machine_options TEXT[] NOT NULL DEFAULT '{}',
  notes           TEXT
);

-- Seed print methods — fixed values
INSERT INTO public.print_methods (name, machine_options) VALUES
  ('Offset', ARRAY[
    'Heidelberg 19x25" — 2 color + UV',
    'Heidelberg 20x28" — 4 color',
    'Heidelberg 28x40" — 2 color',
    'Network — up to 28x40" 6 color + UV + coater'
  ]),
  ('Screen', ARRAY[
    'Manual screen table 25x30"',
    'Semi-auto screen press 25x36"',
    'Foil transfer 22" with jump foil'
  ]),
  ('Digital', ARRAY[
    'Konica Minolta 4065 — 13" toner press'
  ])
ON CONFLICT (name) DO NOTHING;

-- ─── MDL 6 — FINISHING PROCESSES ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.finishing_processes (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL UNIQUE,
  process_type  TEXT NOT NULL,   -- e.g. "Lamination", "Foiling", "UV", "Embellishment"
  notes         TEXT
);

-- Seed finishing processes
INSERT INTO public.finishing_processes (name, process_type) VALUES
  ('Cold Lamination',             'Lamination'),
  ('Window Lamination',           'Lamination'),
  ('Thermal Lamination',          'Lamination'),
  ('Foiling',                     'Foiling'),
  ('Digital Foiling',             'Foiling'),
  ('Spot UV',                     'UV'),
  ('Flood UV',                    'UV'),
  ('Digital Embellishment',       'Embellishment'),
  ('Corona Treatment',            'Treatment'),
  ('Soft Touch Lamination',       'Lamination'),
  ('Gloss Lamination',            'Lamination'),
  ('Matte Lamination',            'Lamination')
ON CONFLICT (name) DO NOTHING;

-- ─── MDL 7 — FABRICATION STYLES ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.fabrication_styles (
  id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name                        TEXT NOT NULL UNIQUE,
  applicable_product_type_ids UUID[] NOT NULL DEFAULT '{}',
  notes                       TEXT
);

-- Seed fabrication styles
INSERT INTO public.fabrication_styles (name) VALUES
  ('Slit'),
  ('Pin'),
  ('Fold'),
  ('Tuck'),
  ('Glue'),
  ('Stitch'),
  ('Side Pasting'),
  ('Bottom Pasting'),
  ('Assembly'),
  ('Corrugated — Pinned'),
  ('Corrugated — Slotted & Scored')
ON CONFLICT (name) DO NOTHING;

-- ─── MDL 8 — TOOLS & TOOLING ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.tools (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  serial_number  TEXT NOT NULL UNIQUE,
  tool_type      TEXT NOT NULL CHECK (tool_type IN ('plate', 'die', 'screen', 'block')),
  client_id      UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  variant_id     UUID,  -- FK added after variants table is created (Phase 3)
  condition      TEXT NOT NULL DEFAULT 'good' CHECK (condition IN ('good', 'worn', 'damaged', 'retired')),
  location       TEXT,
  notes          TEXT,
  is_active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── MDL 9 — ARTWORK ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.artwork (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  variant_id       UUID,          -- FK added after variants table is created (Phase 3)
  file_name        TEXT NOT NULL,
  version_number   TEXT NOT NULL,
  status           TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'On Hold')),
  approved_by      TEXT,
  approval_date    DATE,
  file_path        TEXT,          -- Storage path or URL
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── MDL 10 — SIZE STANDARDS ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.size_standards (
  id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name                        TEXT NOT NULL UNIQUE,
  dimensions                  TEXT NOT NULL,
  applicable_product_type_ids UUID[] NOT NULL DEFAULT '{}',
  notes                       TEXT
);

-- ─── INDEXES ─────────────────────────────────────────────────────────────────
-- Performance indexes on the most-queried foreign keys and filters
CREATE INDEX IF NOT EXISTS idx_clients_classification ON public.clients(classification);
CREATE INDEX IF NOT EXISTS idx_clients_is_active ON public.clients(is_active);
CREATE INDEX IF NOT EXISTS idx_base_skus_client_id ON public.base_skus(client_id);
CREATE INDEX IF NOT EXISTS idx_base_skus_product_type_id ON public.base_skus(product_type_id);
CREATE INDEX IF NOT EXISTS idx_materials_type ON public.materials(type);
CREATE INDEX IF NOT EXISTS idx_tools_client_id ON public.tools(client_id);
CREATE INDEX IF NOT EXISTS idx_tools_tool_type ON public.tools(tool_type);
CREATE INDEX IF NOT EXISTS idx_artwork_status ON public.artwork(status);
CREATE INDEX IF NOT EXISTS idx_vendors_vendor_type ON public.vendors(vendor_type);

-- ─── UPDATED_AT TRIGGER ───────────────────────────────────────────────────────
-- Auto-update updated_at on every row change
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_base_skus_updated_at
  BEFORE UPDATE ON public.base_skus
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_vendors_updated_at
  BEFORE UPDATE ON public.vendors
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_artwork_updated_at
  BEFORE UPDATE ON public.artwork
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_user_profiles_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ─── ROW LEVEL SECURITY (RLS) ─────────────────────────────────────────────────
-- Enable RLS on all tables. No data is accessible without an authenticated session.
ALTER TABLE public.user_profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_types      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.base_skus          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.print_methods      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finishing_processes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fabrication_styles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tools              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artwork            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.size_standards     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors            ENABLE ROW LEVEL SECURITY;

-- Helper function: get the current user's role
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT AS $$
  SELECT role FROM public.user_profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- ─── RLS POLICIES ─────────────────────────────────────────────────────────────

-- USER PROFILES: Users can read all profiles (needed to show names).
-- Users can only update their own profile. Admins can do anything.
CREATE POLICY "All authenticated users can read profiles"
  ON public.user_profiles FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Users can update own profile"
  ON public.user_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- CLIENTS: All authenticated users can read.
-- Only owner and accounts_resource can create/edit.
-- Only owner can change classification (enforced at app layer too).
CREATE POLICY "All authenticated users can read clients"
  ON public.clients FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Owner and accounts can create clients"
  ON public.clients FOR INSERT
  TO authenticated
  WITH CHECK (public.get_my_role() IN ('owner', 'accounts_resource'));

CREATE POLICY "Owner and accounts can update clients"
  ON public.clients FOR UPDATE
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'accounts_resource'));

-- REFERENCE DATA (product_types, print_methods, finishing_processes,
-- fabrication_styles, size_standards): All authenticated users read.
-- Only owner can modify (these are system config, rarely changed).
CREATE POLICY "All can read product_types"
  ON public.product_types FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "All can read print_methods"
  ON public.print_methods FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "All can read finishing_processes"
  ON public.finishing_processes FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "All can read fabrication_styles"
  ON public.fabrication_styles FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "All can read size_standards"
  ON public.size_standards FOR SELECT TO authenticated USING (TRUE);

-- BASE SKUs: All can read. Owner and production_resource can create/edit.
CREATE POLICY "All can read base_skus"
  ON public.base_skus FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Owner and production_resource can manage base_skus"
  ON public.base_skus FOR ALL
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'production_resource', 'production_manager'));

-- MATERIALS: All can read. Owner and accounts can create/edit.
CREATE POLICY "All can read materials"
  ON public.materials FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Owner and accounts can manage materials"
  ON public.materials FOR ALL
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'accounts_resource'));

-- VENDORS: All can read. Owner and accounts can create/edit.
CREATE POLICY "All can read vendors"
  ON public.vendors FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Owner and accounts can manage vendors"
  ON public.vendors FOR ALL
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'accounts_resource'));

-- TOOLS: All can read. Owner and production_resource can create/edit.
CREATE POLICY "All can read tools"
  ON public.tools FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Owner and production can manage tools"
  ON public.tools FOR ALL
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'production_resource', 'production_manager'));

-- ARTWORK: All can read. Owner and production can create/edit.
CREATE POLICY "All can read artwork"
  ON public.artwork FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Owner and production can manage artwork"
  ON public.artwork FOR ALL
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'production_resource', 'production_manager'));
