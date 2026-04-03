import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { ClassBadge, StatusBadge, AtRiskBadge } from '@/components/shared/Badges';
import { formatDate, daysRemaining, cn } from '@/lib/utils';

export default async function JobCardsPage({
  searchParams,
}: {
  searchParams: { filter?: string; status?: string };
}) {
  const supabase = createClient();

  let query = supabase
    .from('job_cards')
    .select(`
      job_card_id, job_number, status, delivery_date, ordered_quantity,
      client_class_at_job, priority_override, current_stage,
      material_status, created_at,
      client:clients(id, name, classification),
      product_type:product_types(id, name),
      stages:job_card_stages(stage_log_id, status, started_at, stage_name)
    `)
    .order('client_class_at_job', { ascending: true })
    .order('delivery_date', { ascending: true, nullsFirst: false });

  if (searchParams.status) {
    query = query.eq('status', searchParams.status);
  }
  if (searchParams.filter === 'pending-release') {
    query = query.in('status', ['created', 'material_confirmed']);
  }

  const { data: jobs = [] } = await query;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Job Cards</h1>
          <p className="text-xs text-[--text-muted] mt-0.5">{jobs.length} jobs</p>
        </div>
        <Link href="/dashboard/job-cards/new" className="btn-primary flex items-center gap-1.5">
          <Plus size={14} /> New Job Card
        </Link>
      </div>

      <div className="flex gap-2 flex-wrap">
        {[
          { label: 'All',                href: '/dashboard/job-cards' },
          { label: 'Pending Release',    href: '/dashboard/job-cards?filter=pending-release' },
          { label: 'In Progress',        href: '/dashboard/job-cards?status=in_progress' },
          { label: 'QC',                 href: '/dashboard/job-cards?status=qc' },
          { label: 'Ready for Dispatch', href: '/dashboard/job-cards?status=ready_for_dispatch' },
          { label: 'Dispatched',         href: '/dashboard/job-cards?status=dispatched' },
        ].map(f => (
          <Link
            key={f.label}
            href={f.href}
            className={cn(
              'px-3 py-1 rounded-full text-xs border transition-colors',
              (!searchParams.filter && !searchParams.status && f.label === 'All') ||
              (searchParams.filter === 'pending-release' && f.label === 'Pending Release') ||
              searchParams.status === f.label
                ? 'bg-brand-600/15 text-brand-400 border-brand-600/30'
                : 'border-[--border] text-[--text-muted] hover:text-[--text-primary]'
            )}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <div className="card overflow-hidden">
        {jobs.length === 0 ? (
          <div className="py-12 text-center text-sm text-[--text-faint]">No job cards found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[--border]">
                  {['Job No', 'Client', 'Class', 'Product', 'Stage', 'Delivery', 'Days', 'Status', ''].map(h => (
                    <th key={h} className="table-cell table-header text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(jobs as any[]).map(job => {
                  const days = daysRemaining(job.delivery_date);
                  const stages = job.stages ?? [];
                  const inProgressStage = stages.find((s: any) => s.status === 'in_progress');
                  const stageStall = inProgressStage?.started_at
                    ? (Date.now() - new Date(inProgressStage.started_at).getTime()) / 36e5 > 24
                    : false;
                  const overdue = job.delivery_date && new Date(job.delivery_date) < new Date()
                    && !['dispatched', 'invoiced'].includes(job.status);
                  const atRisk = overdue || stageStall;

                  return (
                    <tr key={job.job_card_id} className={cn('table-row', atRisk && 'border-l-2 border-l-red-500')}>
                      <td className="table-cell">
                        <Link href={`/dashboard/job-cards/${job.job_card_id}`} className="text-brand-400 hover:underline font-mono text-xs font-medium">
                          {job.job_number}
                        </Link>
                      </td>
                      <td className="table-cell text-sm">{job.client?.name ?? '—'}</td>
                      <td className="table-cell"><ClassBadge cls={job.client_class_at_job} /></td>
                      <td className="table-cell text-sm text-[--text-muted]">{job.product_type?.name ?? '—'}</td>
                      <td className="table-cell text-xs text-[--text-muted]">{job.current_stage ?? '—'}</td>
                      <td className="table-cell text-xs text-[--text-muted]">{formatDate(job.delivery_date)}</td>
                      <td className="table-cell">
                        {days !== null && (
                          <span className={cn('text-xs font-mono', days < 0 ? 'text-red-400' : days <= 2 ? 'text-amber-400' : 'text-[--text-muted]')}>
                            {days < 0 ? `−${Math.abs(days)}d` : `${days}d`}
                          </span>
                        )}
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={job.status} />
                          {atRisk && <AtRiskBadge />}
                        </div>
                      </td>
                      <td className="table-cell">
                        <Link href={`/dashboard/job-cards/${job.job_card_id}`} className="text-xs text-[--text-muted] hover:text-[--text-primary]">
                          Open →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}