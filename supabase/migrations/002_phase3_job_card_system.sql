-- ============================================================================
-- BOS — Phase 3: Job Card System & All Operational Tables
-- Migration: 002_phase3_job_card_system.sql
-- Run ONLY after Phase 2 MDL tables are validated against 10+ real jobs.
-- ============================================================================

-- ─── VARIANTS ─────────────────────────────────────────────────────────────────
-- Variants live under a Base SKU. Each variant is a unique combination
-- of size, material, print method, finishing, and fabrication style.
CREATE TABLE IF NOT EXISTS public.variants (
  id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  variant_code            TEXT NOT NULL UNIQUE,
  sku_id                  UUID NOT NULL REFERENCES public.base_skus(id) ON DELETE RESTRICT,
  size                    TEXT,
  material_id             UUID REFERENCES public.materials(id) ON DELETE SET NULL,
  print_method_id         UUID REFERENCES public.print_methods(id) ON DELETE SET NULL,
  finishing_process_ids   UUID[] NOT NULL DEFAULT '{}',
  fabrication_style_id    UUID REFERENCES public.fabrication_styles(id) ON DELETE SET NULL,
  quantity_bracket        TEXT,   -- e.g. "500-1000", "1000-5000"
  is_active               BOOLEAN NOT NULL DEFAULT TRUE,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Now that variants table exists, add the FK from tools and artwork
ALTER TABLE public.tools
  ADD CONSTRAINT tools_variant_id_fkey
  FOREIGN KEY (variant_id) REFERENCES public.variants(id) ON DELETE SET NULL;

ALTER TABLE public.artwork
  ADD CONSTRAINT artwork_variant_id_fkey
  FOREIGN KEY (variant_id) REFERENCES public.variants(id) ON DELETE RESTRICT;

-- ─── ORDERS ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.orders (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number          TEXT NOT NULL UNIQUE,
  client_id             UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  date_received         DATE NOT NULL DEFAULT CURRENT_DATE,
  delivery_expectation  DATE,
  brother_confirmed     BOOLEAN NOT NULL DEFAULT FALSE,
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── SALES ORDERS ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.sales_orders (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  so_number             TEXT NOT NULL UNIQUE,
  order_id              UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  client_id             UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  product_description   TEXT NOT NULL,
  quantity              INTEGER NOT NULL CHECK (quantity > 0),
  delivery_expectation  DATE,
  special_instructions  TEXT,
  created_by            UUID NOT NULL REFERENCES public.user_profiles(id),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Back-reference: add so_id to orders after sales_orders table exists
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS so_id UUID REFERENCES public.sales_orders(id) ON DELETE SET NULL;

-- ─── JOB CARDS ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.job_cards (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  -- Format: RW-[ORDER_REF]-[SEQ] e.g. RW-015-03
  job_number            TEXT NOT NULL UNIQUE,
  order_id              UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  -- NULL for top-level jobs. Set to parent job ID for child jobs.
  parent_job_id         UUID REFERENCES public.job_cards(id) ON DELETE RESTRICT,
  client_id             UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  product_type_id       UUID NOT NULL REFERENCES public.product_types(id) ON DELETE RESTRICT,
  base_sku_id           UUID NOT NULL REFERENCES public.base_skus(id) ON DELETE RESTRICT,
  variant_id            UUID NOT NULL REFERENCES public.variants(id) ON DELETE RESTRICT,
  material_id           UUID REFERENCES public.materials(id) ON DELETE SET NULL,
  artwork_id            UUID REFERENCES public.artwork(id) ON DELETE SET NULL,
  -- Ordered array of stage names for this job's production route
  route                 TEXT[] NOT NULL DEFAULT '{}',
  current_stage         TEXT,
  status                TEXT NOT NULL DEFAULT 'Created' CHECK (status IN (
                          'Created',
                          'Material Confirmed',
                          'Released',
                          'In Progress',
                          'QC',
                          'Packing',
                          'Ready for Dispatch',
                          'Dispatched',
                          'Invoiced'
                        )),
  -- Locked until status = 'Material Confirmed'. Enforced at app layer.
  delivery_date         DATE,
  ordered_quantity      INTEGER NOT NULL CHECK (ordered_quantity > 0),
  -- Snapshot of client class at job creation time — historical accuracy
  client_class_at_time  TEXT NOT NULL CHECK (client_class_at_time IN ('A', 'B', 'C')),
  -- Job-level priority override. Does NOT affect client master classification.
  priority_override     BOOLEAN NOT NULL DEFAULT FALSE,
  -- True if this job card has child job cards
  is_parent             BOOLEAN NOT NULL DEFAULT FALSE,
  -- Only set on parent jobs: A = separate elements, B = assembled product
  multi_element_type    TEXT CHECK (multi_element_type IN ('A', 'B')),
  floor_notes           TEXT,
  -- Tracking fields
  material_confirmed_at TIMESTAMPTZ,
  released_by           UUID REFERENCES public.user_profiles(id),
  released_at           TIMESTAMPTZ,
  dispatched_at         TIMESTAMPTZ,
  invoiced_at           TIMESTAMPTZ,
  created_by            UUID NOT NULL REFERENCES public.user_profiles(id),
  is_active             BOOLEAN NOT NULL DEFAULT TRUE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── JOB CARD STAGES ─────────────────────────────────────────────────────────
-- One row per stage in the job's route. Created when job card is created.
CREATE TABLE IF NOT EXISTS public.job_card_stages (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_card_id           UUID NOT NULL REFERENCES public.job_cards(id) ON DELETE CASCADE,
  stage_name            TEXT NOT NULL,
  planned_sequence      INTEGER NOT NULL,  -- 1-based order in the route
  status                TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN (
                          'Pending',
                          'In Progress',
                          'Complete',
                          'Skipped',
                          'Out for Process'
                        )),
  started_at            TIMESTAMPTZ,
  completed_at          TIMESTAMPTZ,
  updated_by            UUID REFERENCES public.user_profiles(id),
  counter               INTEGER,         -- Actual physical count from floor
  sign_off              TEXT,            -- Name of person who signed off
  -- Outsourced process fields (when status = 'Out for Process')
  vendor_name           TEXT,
  expected_return_date  DATE,
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (job_card_id, planned_sequence)
);

-- ─── PURCHASE ORDERS ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  po_number              TEXT NOT NULL UNIQUE,
  job_card_id            UUID REFERENCES public.job_cards(id) ON DELETE SET NULL,
  material_id            UUID NOT NULL REFERENCES public.materials(id) ON DELETE RESTRICT,
  vendor_id              UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
  quantity               NUMERIC NOT NULL CHECK (quantity > 0),
  required_by_date       DATE NOT NULL,
  status                 TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Received', 'Partial')),
  vendor_confirmed_date  DATE,
  created_by             UUID NOT NULL REFERENCES public.user_profiles(id),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── GOODS RECEIPT NOTES (GRN) ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.grns (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  grn_number          TEXT NOT NULL UNIQUE,
  po_id               UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE RESTRICT,
  quantity_ordered    NUMERIC NOT NULL,
  quantity_received   NUMERIC NOT NULL,
  discrepancy_note    TEXT,
  received_by         TEXT NOT NULL,   -- Name of person confirming receipt
  received_at         DATE NOT NULL DEFAULT CURRENT_DATE,
  created_by          UUID NOT NULL REFERENCES public.user_profiles(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── DELIVERY CHALLANS ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.delivery_challans (
  id                           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dc_number                    TEXT NOT NULL UNIQUE,
  job_card_id                  UUID NOT NULL REFERENCES public.job_cards(id) ON DELETE RESTRICT,
  client_id                    UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  quantity                     INTEGER NOT NULL,
  dispatch_date                DATE NOT NULL DEFAULT CURRENT_DATE,
  vehicle_or_courier_details   TEXT,
  each_pkt_bundle_qty          INTEGER,
  bundle_pkt_total             INTEGER,
  half_delivery_qty            INTEGER,   -- For partial dispatch
  created_by                   UUID NOT NULL REFERENCES public.user_profiles(id),
  created_at                   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── JOB CARD COMMENTS (Internal Ticketing) ──────────────────────────────────
-- Append-only in practice. Soft delete only. Never hard delete.
CREATE TABLE IF NOT EXISTS public.job_card_comments (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_card_id      UUID NOT NULL REFERENCES public.job_cards(id) ON DELETE CASCADE,
  posted_by        UUID NOT NULL REFERENCES public.user_profiles(id),
  entry_type       TEXT NOT NULL CHECK (entry_type IN ('note', 'flag', 'escalation')),
  body             TEXT NOT NULL CHECK (char_length(body) <= 500),
  -- NULL for 'note' type. 'open' by default for flag and escalation.
  status           TEXT CHECK (status IN ('open', 'resolved')),
  resolved_by      UUID REFERENCES public.user_profiles(id),
  resolution_note  TEXT CHECK (char_length(resolution_note) <= 500),
  resolved_at      TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Soft delete: never set is_deleted = TRUE without Owner approval
  is_deleted       BOOLEAN NOT NULL DEFAULT FALSE
);

-- Constraint: resolution_note is mandatory when resolving
ALTER TABLE public.job_card_comments
  ADD CONSTRAINT require_resolution_note
  CHECK (
    status != 'resolved' OR resolution_note IS NOT NULL
  );

-- ─── AUDIT LOG ────────────────────────────────────────────────────────────────
-- Append-only. Immutable. Every action in the system is logged here.
-- This table is NEVER updated or deleted from. INSERT only.
CREATE TABLE IF NOT EXISTS public.audit_log (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  action_type  TEXT NOT NULL,    -- e.g. 'job_released', 'priority_changed', 'dispatched'
  record_id    TEXT NOT NULL,    -- ID of the affected record (as text for flexibility)
  record_type  TEXT NOT NULL,    -- e.g. 'job_card', 'client', 'purchase_order'
  user_id      UUID NOT NULL REFERENCES public.user_profiles(id),
  metadata     JSONB,            -- Before/after values, extra context
  timestamp    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── AUTO-NUMBER SEQUENCES ────────────────────────────────────────────────────
-- Sequences for generating unique document numbers

-- Job number counter per order (tracks how many jobs an order has)
-- Handled at application layer using order_id + count

-- Standalone sequences for document numbers
CREATE SEQUENCE IF NOT EXISTS seq_so_number START 1 INCREMENT 1;
CREATE SEQUENCE IF NOT EXISTS seq_po_number START 1 INCREMENT 1;
CREATE SEQUENCE IF NOT EXISTS seq_grn_number START 1 INCREMENT 1;
CREATE SEQUENCE IF NOT EXISTS seq_dc_number START 1 INCREMENT 1;
CREATE SEQUENCE IF NOT EXISTS seq_order_number START 1 INCREMENT 1;
CREATE SEQUENCE IF NOT EXISTS seq_client_code START 1 INCREMENT 1;
CREATE SEQUENCE IF NOT EXISTS seq_vendor_code START 1 INCREMENT 1;
CREATE SEQUENCE IF NOT EXISTS seq_material_code START 1 INCREMENT 1;

-- ─── INDEXES ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_variants_sku_id ON public.variants(sku_id);
CREATE INDEX IF NOT EXISTS idx_orders_client_id ON public.orders(client_id);
CREATE INDEX IF NOT EXISTS idx_orders_date_received ON public.orders(date_received);
CREATE INDEX IF NOT EXISTS idx_job_cards_order_id ON public.job_cards(order_id);
CREATE INDEX IF NOT EXISTS idx_job_cards_client_id ON public.job_cards(client_id);
CREATE INDEX IF NOT EXISTS idx_job_cards_status ON public.job_cards(status);
CREATE INDEX IF NOT EXISTS idx_job_cards_delivery_date ON public.job_cards(delivery_date);
CREATE INDEX IF NOT EXISTS idx_job_cards_client_class ON public.job_cards(client_class_at_time);
CREATE INDEX IF NOT EXISTS idx_job_cards_parent_job_id ON public.job_cards(parent_job_id);
CREATE INDEX IF NOT EXISTS idx_job_card_stages_job_card_id ON public.job_card_stages(job_card_id);
CREATE INDEX IF NOT EXISTS idx_job_card_stages_status ON public.job_card_stages(status);
CREATE INDEX IF NOT EXISTS idx_job_card_comments_job_card_id ON public.job_card_comments(job_card_id);
CREATE INDEX IF NOT EXISTS idx_job_card_comments_entry_type ON public.job_card_comments(entry_type);
CREATE INDEX IF NOT EXISTS idx_job_card_comments_status ON public.job_card_comments(status);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON public.purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_job_card_id ON public.purchase_orders(job_card_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_record_id ON public.audit_log(record_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON public.audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_timestamp ON public.audit_log(timestamp);

-- Updated_at triggers for new tables
CREATE TRIGGER set_variants_updated_at
  BEFORE UPDATE ON public.variants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_job_cards_updated_at
  BEFORE UPDATE ON public.job_cards
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_job_card_stages_updated_at
  BEFORE UPDATE ON public.job_card_stages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_purchase_orders_updated_at
  BEFORE UPDATE ON public.purchase_orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ─── RLS FOR PHASE 3 TABLES ───────────────────────────────────────────────────
ALTER TABLE public.variants             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_orders         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_cards            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_card_stages      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grns                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_challans    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_card_comments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log            ENABLE ROW LEVEL SECURITY;

-- VARIANTS: All authenticated users can read. Production roles can manage.
CREATE POLICY "All can read variants"
  ON public.variants FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Production roles can manage variants"
  ON public.variants FOR ALL
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'production_manager', 'production_resource'));

-- ORDERS & SALES ORDERS: All can read.
CREATE POLICY "All can read orders"
  ON public.orders FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Owner and accounts can manage orders"
  ON public.orders FOR ALL
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'accounts_resource'));

CREATE POLICY "All can read sales_orders"
  ON public.sales_orders FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Owner and accounts can manage sales_orders"
  ON public.sales_orders FOR ALL
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'accounts_resource'));

-- JOB CARDS: All can read. Role-specific write permissions.
CREATE POLICY "All can read job_cards"
  ON public.job_cards FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Production roles can create job_cards"
  ON public.job_cards FOR INSERT
  TO authenticated
  WITH CHECK (public.get_my_role() IN ('owner', 'production_manager', 'production_resource'));

CREATE POLICY "Production roles can update job_cards"
  ON public.job_cards FOR UPDATE
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'production_manager', 'production_resource', 'dispatch_resource'));

-- JOB CARD STAGES: All can read. Production Resource updates.
CREATE POLICY "All can read job_card_stages"
  ON public.job_card_stages FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Production roles can manage stages"
  ON public.job_card_stages FOR ALL
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'production_manager', 'production_resource'));

-- PURCHASE ORDERS: All can read. Owner and accounts can manage.
CREATE POLICY "All can read purchase_orders"
  ON public.purchase_orders FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Owner and accounts can manage purchase_orders"
  ON public.purchase_orders FOR ALL
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'accounts_resource'));

-- GRNs: All can read. Owner and accounts can manage.
CREATE POLICY "All can read grns"
  ON public.grns FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Owner and accounts can manage grns"
  ON public.grns FOR ALL
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'accounts_resource'));

-- DELIVERY CHALLANS: All can read. Owner and dispatch can create.
CREATE POLICY "All can read delivery_challans"
  ON public.delivery_challans FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Owner and dispatch can manage delivery_challans"
  ON public.delivery_challans FOR ALL
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'dispatch_resource'));

-- JOB CARD COMMENTS: All can read non-deleted. Role-specific write.
CREATE POLICY "All can read non-deleted comments"
  ON public.job_card_comments FOR SELECT
  TO authenticated
  USING (is_deleted = FALSE);

CREATE POLICY "All authenticated users can post comments"
  ON public.job_card_comments FOR INSERT
  TO authenticated
  WITH CHECK (TRUE);

CREATE POLICY "Owner and managers can update comments (resolve)"
  ON public.job_card_comments FOR UPDATE
  TO authenticated
  USING (public.get_my_role() IN ('owner', 'production_manager'));

-- AUDIT LOG: Everyone can read. The system inserts (via service role or triggers).
-- No user can update or delete from audit_log — enforced below.
CREATE POLICY "All can read audit_log"
  ON public.audit_log FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "System can insert to audit_log"
  ON public.audit_log FOR INSERT TO authenticated WITH CHECK (TRUE);

-- Prevent any UPDATE or DELETE on audit_log
CREATE POLICY "No updates to audit_log"
  ON public.audit_log FOR UPDATE TO authenticated USING (FALSE);

CREATE POLICY "No deletes from audit_log"
  ON public.audit_log FOR DELETE TO authenticated USING (FALSE);

-- ─── DASHBOARD SUMMARY VIEW ───────────────────────────────────────────────────
-- A view that computes the 8 summary strip metrics in one query.
-- Used by the dashboard to get all numbers in a single DB round-trip.
CREATE OR REPLACE VIEW public.dashboard_summary AS
SELECT
  -- Total active jobs: In Progress or Released
  (SELECT COUNT(*) FROM public.job_cards
   WHERE status IN ('In Progress', 'Released') AND is_active = TRUE
  ) AS total_active_jobs,

  -- Jobs at risk: overdue OR stage stall (>24h) OR material gap (<3 days, no material)
  (SELECT COUNT(DISTINCT jc.id) FROM public.job_cards jc
   LEFT JOIN public.job_card_stages jcs
     ON jcs.job_card_id = jc.id AND jcs.status = 'In Progress'
   WHERE jc.is_active = TRUE
     AND jc.status NOT IN ('Dispatched', 'Invoiced')
     AND (
       -- Trigger 1: overdue
       (jc.delivery_date < CURRENT_DATE AND jc.status != 'Dispatched')
       -- Trigger 2: stage stall >24h
       OR (jcs.started_at IS NOT NULL AND jcs.started_at < NOW() - INTERVAL '24 hours')
       -- Trigger 3: material gap — Created, delivery in <=3 days, no material confirmed
       OR (jc.status = 'Created' AND jc.delivery_date <= CURRENT_DATE + 3
           AND jc.material_confirmed_at IS NULL)
     )
  ) AS jobs_at_risk,

  -- Due today
  (SELECT COUNT(*) FROM public.job_cards
   WHERE delivery_date = CURRENT_DATE
     AND status NOT IN ('Dispatched', 'Invoiced')
     AND is_active = TRUE
  ) AS due_today,

  -- Due tomorrow
  (SELECT COUNT(*) FROM public.job_cards
   WHERE delivery_date = CURRENT_DATE + 1
     AND status NOT IN ('Dispatched', 'Invoiced')
     AND is_active = TRUE
  ) AS due_tomorrow,

  -- Pending release
  (SELECT COUNT(*) FROM public.job_cards
   WHERE status IN ('Created', 'Material Confirmed')
     AND is_active = TRUE
  ) AS pending_release,

  -- Out for outsourcing
  (SELECT COUNT(DISTINCT job_card_id) FROM public.job_card_stages
   WHERE status = 'Out for Process'
  ) AS out_for_outsourcing,

  -- Open flags (internal ticketing)
  (SELECT COUNT(*) FROM public.job_card_comments
   WHERE entry_type = 'flag' AND status = 'open' AND is_deleted = FALSE
  ) AS open_flags,

  -- Open escalations (internal ticketing)
  (SELECT COUNT(*) FROM public.job_card_comments
   WHERE entry_type = 'escalation' AND status = 'open' AND is_deleted = FALSE
  ) AS open_escalations;
