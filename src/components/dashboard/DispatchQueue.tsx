'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ClassBadge, StatusBadge } from '@/components/shared/Badges';
import { formatDate, cn } from '@/lib/utils';
import type { JobCard } from '@/types';

interface DispatchQueueProps {
  jobs: JobCard[];
}

export function DispatchQueue({ jobs }: DispatchQueueProps) {
  const [collapsed, setCollapsed] = useState(false);

  const ready = jobs.filter(j => j.status === 'ready_for_dispatch');
  const dispatched = jobs.filter(j => j.status === 'dispatched');

  return (
    <section className="card">
      <div
        className="flex items-center justify-between px-4 py-3 border-b border-[--border] cursor-pointer"
        onClick={() => setCollapsed(c => !c)}
      >
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-medium">Dispatch & Invoicing</h2>
          <span className="badge bg-green-500/10 text-green-400 border border-green-500/20">
            {ready.length} ready
          </span>
          <span className="badge bg-[--bg-elevated] text-[--text-muted]">
            {dispatched.length} dispatched
          </span>
        </div>
        <button className="text-[--text-muted] hover:text-[--text-primary]">
          {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </button>
      </div>

      {!collapsed && (
        jobs.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-[--text-faint]">
            No jobs in dispatch queue
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[--border]">
                  {['Job ID', 'Client', 'Class', 'Product', 'Qty', 'Delivery Date', 'Challan', 'Invoice', 'Status'].map(h => (
                    <th key={h} className="table-cell table-header text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {jobs.map(job => {
                  const challans = (job as any).delivery_challans ?? [];
                  const challanRaised = challans.length > 0;
                  const invoiceTriggered = job.status === 'dispatched';

                  return (
                    <tr key={job.job_card_id} className="table-row">
                      <td className="table-cell">
                        <Link
                          href={`/dashboard/job-cards/${job.job_card_id}`}
                          className="text-brand-400 hover:underline font-mono text-xs"
                        >
                          {job.job_number}
                        </Link>
                      </td>
                      <td className="table-cell text-sm">{(job.client as any)?.name ?? '—'}</td>
                      <td className="table-cell"><ClassBadge cls={job.client_class_at_job} /></td>
                      <td className="table-cell text-sm text-[--text-muted]">{(job.product_type as any)?.name ?? '—'}</td>
                      <td className="table-cell text-sm font-mono">{job.ordered_quantity.toLocaleString()}</td>
                      <td className="table-cell text-xs text-[--text-muted]">{formatDate(job.delivery_date)}</td>
                      <td className="table-cell">
                        <span className={cn('text-xs', challanRaised ? 'text-emerald-400' : 'text-[--text-faint]')}>
                          {challanRaised ? `✓ ${challans[0]?.dc_number}` : '—'}
                        </span>
                      </td>
                      <td className="table-cell">
                        <span className={cn('text-xs', invoiceTriggered ? 'text-emerald-400' : 'text-[--text-faint]')}>
                          {invoiceTriggered ? '✓ Triggered' : '—'}
                        </span>
                      </td>
                      <td className="table-cell">
                        <StatusBadge status={job.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}
    </section>
  );
}
