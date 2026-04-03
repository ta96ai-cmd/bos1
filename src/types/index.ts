/**
 * BOS — Core Type Definitions
 * Every entity in this file maps directly to a database table or enum.
 * Do NOT add types here that are not in the spec — keep this clean.
 */

// ─── User Roles ──────────────────────────────────────────────────────────────
// Owner and Brother share the same role ('owner'). Two users, one role.
export type UserRole =
  | 'owner'          // includes Brother — identical permissions
  | 'production_manager'
  | 'production_resource'
  | 'accounts_resource'
  | 'dispatch_resource';
// Note: 'inventory_resource' is deferred to Phase 2. Not built yet.

export interface BosUser {
  id: string;          // Supabase auth.users UUID
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

// ─── Client Classification ────────────────────────────────────────────────────
// A = top priority (never delayed), B = standard, C = lowest priority
// Change is Owner-only. This is enforced in the UI and RLS.
export type ClientClass = 'A' | 'B' | 'C';

// ─── MDL 1 — Clients ─────────────────────────────────────────────────────────
export interface Client {
  id: string;
  client_code: string | null;    // optional — added via ALTER TABLE
  name: string;
  billing_address: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  gst_number: string | null;
  payment_terms: string | null;
  classification: ClientClass;
  active: boolean;               // DB column is 'active' not 'is_active'
  created_at: string;
  updated_at: string;
}

// ─── MDL 2 — Product Types ───────────────────────────────────────────────────
export type ProductTypeName =
  | 'Cards'
  | 'Monocartons'
  | 'Paper Boxes'
  | 'Corrugated Boxes'
  | 'Rigid Boxes'
  | 'Bags'
  | 'Labels & Stickers'
  | 'Tags';

export interface ProductType {
  id: string;
  name: ProductTypeName;
  description: string | null;
  active: boolean;
}

// ─── MDL 3 — Base SKUs ───────────────────────────────────────────────────────
export interface BaseSku {
  id: string;
  sku_code: string | null;
  client_id: string;
  product_type_id: string;
  name: string;
  active: boolean;
  created_at: string;
  client?: Client;
  product_type?: ProductType;
}

// ─── MDL 4 — Materials ───────────────────────────────────────────────────────
export interface Material {
  id: string;
  material_code: string | null;  // optional — added via ALTER TABLE
  material_type: string;         // DB column is 'material_type' not 'type'
  description: string;
  gsm: number | null;
  standard_size: string | null;
  unit_of_measure: string;
  default_vendor_id: string | null;
  active: boolean;
  default_vendor?: Vendor;
}

// ─── MDL 5 — Print Methods ───────────────────────────────────────────────────
export type PrintMethodName = 'Offset' | 'Screen' | 'Digital';

export interface PrintMethod {
  id: string;
  name: PrintMethodName;
  machine_options: string[];    // e.g. ["Heidelberg 19x25 2C", "Heidelberg 20x28 4C"]
  notes: string | null;
}

// ─── MDL 6 — Finishing Processes ─────────────────────────────────────────────
export interface FinishingProcess {
  id: string;
  name: string;
  process_type: string;
  active: boolean;
}

// ─── MDL 7 — Fabrication Styles ──────────────────────────────────────────────
export interface FabricationStyle {
  id: string;
  name: string;
  active: boolean;
}

// ─── MDL 8 — Tools & Tooling ─────────────────────────────────────────────────
// DB table name: tools_and_tooling
export type ToolType = 'plate' | 'die' | 'screen' | 'block';
export type ToolCondition = 'good' | 'worn' | 'damaged' | 'retired';

export interface Tool {
  id: string;
  serial_id: string;             // DB column is 'serial_id' not 'serial_number'
  tool_type: ToolType;
  client_id: string;
  variant_id: string | null;
  condition: ToolCondition;
  location: string | null;
  notes: string | null;
  active: boolean;               // DB column is 'active' not 'is_active'
  created_at: string;
}

// ─── MDL 9 — Artwork ─────────────────────────────────────────────────────────
export type ArtworkStatus = 'Pending' | 'Approved' | 'On Hold';

export interface Artwork {
  id: string;
  variant_id: string;            // FK → variants
  file_name: string;
  version_number: string;        // e.g. "v1", "v2.1"
  status: ArtworkStatus;
  approved_by: string | null;    // Name or user ID
  approval_date: string | null;
  file_path: string | null;      // Storage path or URL
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ─── MDL 10 — Size Standards ─────────────────────────────────────────────────
export interface SizeStandard {
  id: string;
  name: string;                  // e.g. "A4", "Business Card", "Custom"
  dimensions: string;            // e.g. "210 x 297 mm" or "88 x 55 mm"
  applicable_product_type_ids: string[]; // FK array → product_types
  notes: string | null;
}

// ─── Vendors / Suppliers (referenced in MDL 4) ───────────────────────────────
export type VendorType = 'regular' | 'spot';

export interface Vendor {
  id: string;
  vendor_code: string | null;    // optional — added via ALTER TABLE
  name: string;
  contact_name: string | null;
  contact_phone: string | null;
  address: string | null;
  material_types_supplied: string | null; // DB stores as text (not array) — check with developer
  vendor_type: VendorType;
  standard_lead_time_days: number | null;
  active: boolean;               // DB column is 'active' not 'is_active'
  created_at: string;
}

// ─── Variants (under Base SKU) ───────────────────────────────────────────────
export interface Variant {
  id: string;
  variant_code: string;
  sku_id: string;
  size: string | null;
  material_id: string | null;
  print_method_id: string | null;
  finishing_process_ids: string[];
  fabrication_style_id: string | null;
  quantity_bracket: string | null;
  active: boolean;               // DB column is 'active' not 'is_active'
  created_at: string;
  sku?: BaseSku;
  material?: Material;
  print_method?: PrintMethod;
  finishing_processes?: FinishingProcess[];
  fabrication_style?: FabricationStyle;
  artwork?: Artwork[];
  tools?: Tool[];
}

// ─── Job Card Status ──────────────────────────────────────────────────────────
export type JobCardStatus =
  | 'created'
  | 'material_confirmed'
  | 'released'
  | 'in_progress'
  | 'qc'
  | 'packing'
  | 'ready_for_dispatch'
  | 'dispatched'
  | 'invoiced';
// ─── Production Stage Status ──────────────────────────────────────────────────
export type StageStatus =
  | 'pending'
  | 'in_progress'
  | 'complete'
  | 'skipped'
  | 'out_for_process';  // Outsourced — job stays In Progress overall

// ─── Production Stage Names ──────────────────────────────────────────────────
export type StageName =
  | 'Cutting'
  | 'Offset Printing'
  | 'Screen Printing'
  | 'Digital Printing'
  | 'Lamination'
  | 'Window Punching'
  | 'Window Lamination'
  | 'Die Punching'
  | 'Foiling'
  | 'Digital Embellishment / Spot UV'
  | 'Corona Treatment'
  | 'Half Cutting / Shape Cutting'
  | 'Corrugation — 2ply Lining'
  | 'Sheet Pasting'
  | 'Slotting & Scoring'
  | 'Pinning'
  | 'Board Pasting'
  | 'Rigid Box Assembly'
  | 'QC'
  | 'Packing';

// ─── Job Card Stage Log ───────────────────────────────────────────────────────
export interface JobCardStage {
  stage_log_id: string;          // DB primary key is 'stage_log_id'
  job_card_id: string;
  stage_name: StageName;
  planned_sequence: number;
  status: StageStatus;
  started_at: string | null;
  completed_at: string | null;
  updated_by: string | null;
  counter: number | null;
  sign_off: string | null;
  vendor_name: string | null;
  expected_return_date: string | null;
  actual_return_date: string | null;   // DB has this extra column
  outsource_notes: string | null;      // DB has this extra column
  created_at: string;
  updated_at: string;
}

// ─── Multi-Element Order Type ─────────────────────────────────────────────────
// Type A = separate elements set (each child has own QC + packing)
// Type B = assembled product (all children feed into Assembly stage)
export type MultiElementType = 'A' | 'B';

// ─── Job Card ─────────────────────────────────────────────────────────────────
export interface JobCard {
  job_card_id: string;           // DB primary key is 'job_card_id' not 'id'
  job_number: string;
  order_id: string;
  parent_job_id: string | null;
  client_id: string;
  product_type_id: string;
  base_sku_id: string;
  variant_id: string;
  material_id: string | null;
  artwork_id: string | null;
  route: StageName[];
  current_stage: StageName | null;
  status: JobCardStatus;
  delivery_date: string | null;
  material_status: string | null;      // DB column — 'Pending' | 'Confirmed'
  ordered_quantity: number;
  client_class_at_job: ClientClass;    // DB column is 'client_class_at_job'
  priority_override: boolean;
  floor_notes: string | null;
  created_by: string;
  released_by: string | null;
  released_at: string | null;
  dispatched_at: string | null;
  dispatched_by: string | null;
  invoice_triggered_at: string | null;
  invoiced_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined relations
  client?: Client;
  product_type?: ProductType;
  base_sku?: BaseSku;
  variant?: Variant;
  stages?: JobCardStage[];
  comments?: JobCardComment[];
  child_jobs?: JobCard[];
}

// ─── Orders ───────────────────────────────────────────────────────────────────
export interface Order {
  order_id: string;              // DB primary key is 'order_id'
  client_id: string;
  date_received: string;
  delivery_expectation: string | null;
  so_id: string | null;
  brother_confirmed: boolean;
  notes: string | null;
  created_at: string;
  client?: Client;
  sales_order?: SalesOrder;
  job_cards?: JobCard[];
}

// ─── Sales Orders ─────────────────────────────────────────────────────────────
export interface SalesOrder {
  so_id: string;                 // DB primary key is 'so_id'
  so_number: string;
  order_id: string;
  client_id: string;
  product_description: string;
  quantity: number;
  delivery_expectation: string | null;
  special_instructions: string | null;
  created_by: string;
  created_at: string;
  client?: Client;
  order?: Order;
}

// ─── Purchase Orders ──────────────────────────────────────────────────────────
export type PurchaseOrderStatus = 'Open' | 'Received' | 'Partial';

export interface PurchaseOrder {
  po_id: string;                 // DB primary key is 'po_id'
  po_number: string;
  job_card_id: string | null;
  material_id: string;
  vendor_id: string;
  quantity: number;
  required_by_date: string;
  status: PurchaseOrderStatus;
  vendor_confirmed_date: string | null;
  shortage_flagged_at: string | null;  // DB has this — useful for KRA tracking
  created_by: string;
  created_at: string;
  material?: Material;
  vendor?: Vendor;
  grn?: GoodsReceiptNote;
}

// ─── Goods Receipt Notes (GRN) ────────────────────────────────────────────────
export interface GoodsReceiptNote {
  grn_id: string;                // DB primary key is 'grn_id'
  grn_number: string;
  po_id: string;
  quantity_ordered: number;
  quantity_received: number;
  discrepancy_note: string | null;
  received_by: string;           // DB stores as uuid (user ID)
  received_at: string;
  purchase_order?: PurchaseOrder;
}

// ─── Delivery Challans ────────────────────────────────────────────────────────
export interface DeliveryChallan {
  dc_id: string;                 // DB primary key is 'dc_id'
  dc_number: string;
  job_card_id: string;
  client_id: string;
  quantity: number;
  partial_quantity: number | null;    // DB column is 'partial_quantity'
  dispatch_date: string;
  vehicle_courier: string | null;     // DB column is 'vehicle_courier'
  created_by: string;
  dispatched_at: string | null;
  job_card?: JobCard;
  client?: Client;
}

// ─── Job Card Comments (Internal Ticketing) ───────────────────────────────────
export type CommentType = 'note' | 'flag' | 'escalation';
export type CommentStatus = 'open' | 'resolved';

export interface JobCardComment {
  comment_id: string;            // DB primary key is 'comment_id'
  job_card_id: string;
  posted_by: string;
  entry_type: CommentType;
  body: string;
  status: CommentStatus | null;
  resolved_by: string | null;
  resolution_note: string | null;
  resolved_at: string | null;
  created_at: string;
  is_deleted: boolean;
  posted_by_user?: BosUser;
  resolved_by_user?: BosUser;
}

// ─── Audit Log ────────────────────────────────────────────────────────────────
export interface AuditLog {
  log_id: string;                // DB primary key is 'log_id'
  action_type: string;
  record_id: string;
  record_type: string;
  user_id: string;
  payload: Record<string, unknown> | null;  // DB column is 'payload' not 'metadata'
  timestamp: string;
}

// ─── Dashboard Summary Strip ──────────────────────────────────────────────────
// The 8 live metrics (6 original + 2 from ticketing)
export interface DashboardSummary {
  total_active_jobs: number;
  jobs_at_risk: number;
  due_today: number;
  due_tomorrow: number;
  pending_release: number;
  out_for_outsourcing: number;
  open_flags: number;       // amber — from internal ticketing
  open_escalations: number; // red — from internal ticketing
}

// ─── At-Risk Trigger Types ────────────────────────────────────────────────────
export type AtRiskTrigger =
  | 'overdue'          // Trigger 1: delivery date passed, not dispatched
  | 'stage_stall'      // Trigger 2: same stage > 24h (default until calibrated)
  | 'material_gap';    // Trigger 3: Created status, delivery within 3 days, no material

export interface AtRiskFlag {
  job_card_id: string;
  triggers: AtRiskTrigger[];
}
