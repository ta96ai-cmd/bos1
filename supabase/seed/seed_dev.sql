-- ============================================================================
-- BOS — Seed File
-- Run ONLY in development/staging. Never in production.
-- Creates test users and sample master data for validation.
-- ============================================================================

-- NOTE: Run migrations 001 and 002 first, then run this seed.
-- NOTE: User records in auth.users must be created via Supabase Dashboard
--       or the Supabase Admin API before inserting into user_profiles.
--       Replace the UUIDs below with the actual auth.users UUIDs.

-- ─── SAMPLE USER PROFILES ─────────────────────────────────────────────────────
-- INSTRUCTION: Create users in Supabase Auth first (Dashboard → Auth → Users)
-- Then replace <UUID_OWNER>, <UUID_PM>, etc. with the real UUIDs.
-- 
-- INSERT INTO public.user_profiles (id, full_name, role) VALUES
--   ('<UUID_OWNER>',    'Owner Name',              'owner'),
--   ('<UUID_BROTHER>',  'Brother Name',            'owner'),        -- same role
--   ('<UUID_PM>',       'Prod Manager Name',       'production_manager'),
--   ('<UUID_PR>',       'Production Resource Name','production_resource'),
--   ('<UUID_ACCOUNTS>', 'Accounts Resource Name',  'accounts_resource'),
--   ('<UUID_DISPATCH>', 'Dispatch Resource Name',  'dispatch_resource');

-- ─── SAMPLE VENDORS ───────────────────────────────────────────────────────────
INSERT INTO public.vendors (vendor_code, name, vendor_type, material_types_supplied, standard_lead_time_days) VALUES
  ('VEN-001', 'ABC Paper Mills',        'regular', ARRAY['Paper', 'Board'], 3),
  ('VEN-002', 'XYZ Packaging Supplies', 'regular', ARRAY['Film', 'Lamination'], 2),
  ('VEN-003', 'Urgent Supplies Co.',    'spot',    ARRAY['Paper', 'Board', 'Film'], 1)
ON CONFLICT (vendor_code) DO NOTHING;

-- ─── SAMPLE CLIENTS ───────────────────────────────────────────────────────────
INSERT INTO public.clients (client_code, name, classification, payment_terms, contact_phone) VALUES
  ('CLT-001', 'Sample Client A — Premium',  'A', '30 days',  '9800000001'),
  ('CLT-002', 'Sample Client B — Regular',  'B', '45 days',  '9800000002'),
  ('CLT-003', 'Sample Client C — Standard', 'B', 'COD',      '9800000003')
ON CONFLICT (client_code) DO NOTHING;

-- ─── SAMPLE MATERIALS ─────────────────────────────────────────────────────────
INSERT INTO public.materials (material_code, type, description, gsm, standard_size, unit_of_measure) VALUES
  ('MAT-001', 'Board',  '300 GSM FBB Board',          300, '25x36 inches', 'sheets'),
  ('MAT-002', 'Board',  '350 GSM Coated Board',        350, '25x36 inches', 'sheets'),
  ('MAT-003', 'Paper',  '130 GSM Art Paper',           130, '25x36 inches', 'sheets'),
  ('MAT-004', 'Paper',  '90 GSM Maplitho',              90, '23x36 inches', 'sheets'),
  ('MAT-005', 'Film',   'BOPP Gloss Lamination Film',  NULL, '24 inches roll', 'rolls'),
  ('MAT-006', 'Film',   'BOPP Matte Lamination Film',  NULL, '24 inches roll', 'rolls'),
  ('MAT-007', 'Board',  'E-Flute Corrugated Board',    NULL, '42 inches', 'sheets')
ON CONFLICT (material_code) DO NOTHING;

-- ─── SAMPLE SIZE STANDARDS ────────────────────────────────────────────────────
INSERT INTO public.size_standards (name, dimensions) VALUES
  ('Business Card',    '88 x 55 mm'),
  ('A5 Portrait',      '148 x 210 mm'),
  ('A4 Portrait',      '210 x 297 mm'),
  ('Standard Bindi',   '100 x 150 mm'),
  ('Duplex Card',      '120 x 180 mm')
ON CONFLICT (name) DO NOTHING;

-- ─── VALIDATION REMINDER ──────────────────────────────────────────────────────
-- After inserting real data, validate EACH of the 10 masters against
-- a minimum of 10 real active jobs before beginning Phase 3.
-- Sign-off from Owner required before developer builds job card system.
