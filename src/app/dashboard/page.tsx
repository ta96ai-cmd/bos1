import { createClient } from '@/lib/supabase/server';
import { SummaryStrip } from '@/components/dashboard/SummaryStrip';
import { IntakeQueue } from '@/components/dashboard/IntakeQueue';
import { FloorView } from '@/components/dashboard/FloorView';
import { DispatchQueue } from '@/components/dashboard/DispatchQueue';
import type { DashboardSummary, JobCard } from '@/types';

export default async function DashboardPage() {
  const supabase = createClient();

  // Fetch all data in parallel — one DB round-trip per query
  const [summaryResult, intakeResult, floorResult, dispatchResult] = await Promise.all([
    // Summary strip — 8 live metrics from the view
    supabase.from('dashboard_summary').select('*').single(),

    // Intake queue — Created or Material Confirmed
    supabase
  .from('job_cards')
  .select(`
    *,
    client:clients(id, name, classification),
    product_type:product_types(id, name),
    base_sku:base_skus(id, name)
  `)
  .in('status', ['created', 'material_confirmed'])
      .order('client_class_at_job', { ascending: true })
      .order('delivery_date', { ascending: true, nullsFirst: false }),

    // Floor view — Released or In Progress
    supabase
      .from('job_cards')
      .select(`
        *,
        client:clients(id, name, classification),
        product_type:product_types(id, name),
        stages:job_card_stages(*)
      `)
      .in('status', ['released', 'in_progress', 'qc', 'packing'])
      .order('client_class_at_job', { ascending: true })
      .order('delivery_date', { ascending: true, nullsFirst: false }),

    // Dispatch queue — Ready for Dispatch or Dispatched
    supabase
  .from('job_cards')
  .select(`
    *,
    client:clients(id, name, classification),
    product_type:product_types(id, name)
  `)
  .in('status', ['ready_for_dispatch', 'dispatched'])
  .order('delivery_date', { ascending: true }),
  ]);

  const summary: DashboardSummary = summaryResult.data ?? {
    total_active_jobs: 0,
    jobs_at_risk: 0,
    due_today: 0,
    due_tomorrow: 0,
    pending_release: 0,
    out_for_outsourcing: 0,
    open_flags: 0,
    open_escalations: 0,
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-lg font-semibold text-[--text-primary]">Dashboard</h1>
        <p className="text-xs text-[--text-muted] mt-0.5">
          Live floor state · {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>

      {/* Section 1 — Summary strip (always visible) */}
      <SummaryStrip summary={summary} />

      {/* Section 2 — Intake queue */}
      <IntakeQueue jobs={(intakeResult.data ?? []) as JobCard[]} />

      {/* Section 3 — Floor view */}
      <FloorView jobs={(floorResult.data ?? []) as JobCard[]} />

      {/* Section 4 — Dispatch & invoicing queue */}
      <DispatchQueue jobs={(dispatchResult.data ?? []) as JobCard[]} />
    </div>
  );
}
