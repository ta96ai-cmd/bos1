'use client';

import { useState } from 'react';
import Link from 'next/link';
import { List, Columns, ChevronDown, ChevronUp } from 'lucide-react';
import { ClassBadge, AtRiskBadge, OutsourcedBadge } from '@/components/shared/Badges';
import { formatDate, daysRemaining, cn } from '@/lib/utils';
import type { JobCard, StageName } from '@/types';

const KANBAN_STAGES: StageName[] = [
  'Cutting', 'Offset Printing', 'Screen Printing', 'Digital Printing',
  'Lamination', 'Window Punching', 'Window Lamination', 'Die Punching',
  'Foiling', 'Digital Embellishment / Spot UV', 'Corona Treatment',
  'Half Cutting / Shape Cutting', 'Corrugation — 2ply Lining', 'Sheet Pasting',
  'Slotting & Scoring', 'Pinning', 'Board Pasting', 'Rigid Box Assembly',
  'QC', 'Packing',
];

function isAtRisk(job: JobCard): boolean {
  const days = daysRemaining(job.delivery_date);
  const stageStall = (job.stages ?? []).some(s => {
    if (s.status !== 'in_progress' || !s.started_at) return false;
    const hours = (Date.now() - new Date(s.started_at).getTime()) / 36e5;
    return hours > 24;
  });
  const overdue = job.delivery_date
    ? new Date(job.delivery_date) < new Date() && job.status !== 'dispatched'
    : false;
  // material_gap: Created, delivery within 3 days, material not confirmed
  const materialGap =
    job.status === 'created' &&
    days !== null &&
    days <= 3 &&
    job.material_status !== 'Confirmed';
  return overdue || stageStall || materialGap;
}

function isOutsourced(job: JobCard): { yes: boolean; vendor?: string } {
  const stage = (job.stages ?? []).find(s => s.status === 'Out for Process');
  return { yes: !!stage, vendor: stage?.vendor_name ?? undefined };
}

interface FloorViewProps {
  jobs: JobCard[];
}

export function FloorView({ jobs }: FloorViewProps) {
  const [mode, setMode] = useState<'list' | 'kanban'>('list');
  const [collapsed, setCollapsed] = useState(false);

  return (
    <section className="card">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[--border]">
        <div
          className="flex items-center gap-2 cursor-pointer"
          onClick={() => setCollapsed(c => !c)}
        >
          <h2 className="text-sm font-medium">Floor View</h2>
          <span className="badge bg-[--bg-elevated] text-[--text-muted]">{jobs.length}</span>
          {collapsed
            ? <ChevronDown size={16} className="text-[--text-muted]" />
            : <ChevronUp size={16} className="text-[--text-muted]" />}
        </div>
        <div className="flex items-center gap-1 bg-[--bg-elevated] rounded-md p-0.5">
          <button
            onClick={() => setMode('list')}
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs transition-colors',
              mode === 'list'
                ? 'bg-[--bg-surface] text-[--text-primary]'
                : 'text-[--text-muted] hover:text-[--text-primary]'
            )}
          >
            <List size={13} /> List
          </button>
          <button
            onClick={() => setMode('kanban')}
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs transition-colors',
              mode === 'kanban'
                ? 'bg-[--bg-surface] text-[--text-primary]'
                : 'text-[--text-muted] hover:text-[--text-primary]'
            )}
          >
            <Columns size={13} /> Kanban
          </button>
        </div>
      </div>

      {!collapsed && (
        mode === 'list'
          ? <FloorListView jobs={jobs} />
          : <FloorKanbanView jobs={jobs} />
      )}
    </section>
  );
}

function FloorListView({ jobs }: { jobs: JobCard[] }) {
  if (jobs.length === 0) {
    return <div className="px-4 py-8 text-center text-sm text-[--text-faint]">No jobs on the floor</div>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-[--border]">
            {['Job ID', 'Client', 'Class', 'Stage', 'Delivery', 'Days', 'Status', ''].map(h => (
              <th key={h} className="table-cell table-header text-left">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {jobs.map(job => {
            const atRisk = isAtRisk(job);
            const outsourced = isOutsourced(job);
            const days = daysRemaining(job.delivery_date);
            return (
              <tr key={job.job_card_id} className={cn('table-row', atRisk && 'border-l-2 border-l-red-500')}>
                <td className="table-cell">
                  <Link href={`/dashboard/job-cards/${job.job_card_id}`} className="text-brand-400 hover:underline font-mono text-xs">
                    {job.job_number}
                  </Link>
                </td>
                <td className="table-cell text-sm">{(job.client as any)?.name ?? '—'}</td>
                <td className="table-cell"><ClassBadge cls={job.client_class_at_job} /></td>
                <td className="table-cell text-sm text-[--text-muted]">{job.current_stage ?? '—'}</td>
                <td className="table-cell text-xs text-[--text-muted]">{formatDate(job.delivery_date)}</td>
                <td className="table-cell">
                  {days !== null && (
                    <span className={cn('text-xs font-mono', days < 0 ? 'text-red-400' : days <= 2 ? 'text-amber-400' : 'text-[--text-muted]')}>
                      {days < 0 ? `${Math.abs(days)}d overdue` : `${days}d`}
                    </span>
                  )}
                </td>
                <td className="table-cell">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {atRisk && <AtRiskBadge />}
                    {outsourced.yes && <OutsourcedBadge vendor={outsourced.vendor} />}
                  </div>
                </td>
                <td className="table-cell"><Link href={`/dashboard/job-cards/${job.job_card_id}`} className="text-xs text-[--text-muted] hover:text-[--text-primary]">

                  View →</Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function FloorKanbanView({ jobs }: { jobs: JobCard[] }) {
  const byStage = new Map<string, JobCard[]>();
  for (const stage of KANBAN_STAGES) byStage.set(stage, []);
  for (const job of jobs) {
    const stage = job.current_stage;
    if (stage && byStage.has(stage)) byStage.get(stage)!.push(job);
  }
  const activeStages = KANBAN_STAGES.filter(s => (byStage.get(s)?.length ?? 0) > 0);
  if (activeStages.length === 0) {
    return <div className="px-4 py-8 text-center text-sm text-[--text-faint]">No jobs on the floor</div>;
  }
  return (
    <div className="p-4 overflow-x-auto">
      <div className="flex gap-3" style={{ minWidth: `${activeStages.length * 200}px` }}>
        {activeStages.map(stage => {
          const stageJobs = byStage.get(stage) ?? [];
          return (
            <div key={stage} className="flex-shrink-0 w-48">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[--text-muted] truncate">{stage}</span>
                <span className="badge bg-[--bg-elevated] text-[--text-faint] text-[10px]">{stageJobs.length}</span>
              </div>
              <div className="space-y-2">
                {stageJobs.map(job => {
                  const atRisk = isAtRisk(job);
                  const outsourced = isOutsourced(job);
                  return (
                    <Link key={job.job_card_id} href={`/dashboard/job-cards/${job.job_card_id}`}>
                      <div className={cn('kanban-card', atRisk && 'border-l-2 border-l-red-500')}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-mono text-[10px] text-[--text-muted]">{job.job_number}</span>
                          <ClassBadge cls={job.client_class_at_job} />
                        </div>
                        <p className="text-xs text-[--text-primary] truncate mb-1">{(job.client as any)?.name ?? '—'}</p>
                        <div className="flex items-center gap-1 flex-wrap">
                          {atRisk && <span className="text-[10px] text-red-400">⚠ Risk</span>}
                          {outsourced.yes && <span className="text-[10px] text-violet-400">↗ Out</span>}
                          {job.delivery_date && <span className="text-[10px] text-[--text-faint]">{formatDate(job.delivery_date)}</span>}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
