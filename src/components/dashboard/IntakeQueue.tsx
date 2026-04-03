'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ClassBadge } from '@/components/shared/Badges';
import { formatDate, daysRemaining, cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import type { JobCard } from '@/types';

interface IntakeQueueProps {
  jobs: JobCard[];
}

export function IntakeQueue({ jobs: initialJobs }: IntakeQueueProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [jobs, setJobs] = useState(initialJobs);
  const [releasing, setReleasing] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  async function handleRelease(jobCardId: string) {
    if (confirmId !== jobCardId) {
      setConfirmId(jobCardId);
      return;
    }
    setReleasing(jobCardId);
    setConfirmId(null);

    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase
      .from('job_cards')
      .update({
        status: 'released',
        released_at: new Date().toISOString(),
        released_by: user?.id,
      })
      .eq('job_card_id', jobCardId);

    if (error) {
      console.error('Release failed:', error);
      setReleasing(null);
      return;
    }

    // Remove from local list immediately
    setJobs(prev => prev.filter(j => j.job_card_id !== jobCardId));
    setReleasing(null);
    // Refresh page data
    router.refresh();
  }

  return (
    <section className="card">
      <div
        className="flex items-center justify-between px-4 py-3 border-b border-[--border] cursor-pointer"
        onClick={() => setCollapsed(c => !c)}
      >
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-medium">Intake Queue</h2>
          <span className="badge bg-[--bg-elevated] text-[--text-muted]">{jobs.length}</span>
        </div>
        <button className="text-[--text-muted] hover:text-[--text-primary]">
          {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </button>
      </div>

      {!collapsed && (
        jobs.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-[--text-faint]">
            No jobs awaiting release
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[--border]">
                  {['Job ID', 'Client', 'Class', 'Product', 'Delivery', 'Artwork', 'Material', 'Action'].map(h => (
                    <th key={h} className="table-cell table-header text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {jobs.map(job => {
                  const days = daysRemaining(job.delivery_date);
                  const artworkStatus = (job.artwork as any)?.status;
                  const artworkOk = artworkStatus === 'Approved';
                  const materialOk = job.material_status === 'Confirmed';
                  const canRelease = artworkOk && materialOk;
                  const isReleasing = releasing === job.job_card_id;
                  const isConfirming = confirmId === job.job_card_id;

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
                      <td className="table-cell">
                        <ClassBadge cls={job.client_class_at_job} />
                      </td>
                      <td className="table-cell text-sm text-[--text-muted]">
                        {(job.product_type as any)?.name ?? '—'}
                      </td>
                      <td className="table-cell">
                        <span className={cn(
                          'text-xs',
                          days !== null && days <= 2 ? 'text-red-400'
                            : days !== null && days <= 5 ? 'text-amber-400'
                            : 'text-[--text-muted]'
                        )}>
                          {formatDate(job.delivery_date)}
                          {days !== null && (
                            <span className="ml-1 text-[--text-faint]">({days}d)</span>
                          )}
                        </span>
                      </td>
                      <td className="table-cell">
                        <span className={cn('text-xs', artworkOk ? 'text-emerald-400' : 'text-amber-400')}>
                          {artworkOk ? '✓ Approved' : `⚠ ${artworkStatus ?? 'Pending'}`}
                        </span>
                      </td>
                      <td className="table-cell">
                        <span className={cn('text-xs', materialOk ? 'text-emerald-400' : 'text-amber-400')}>
                          {materialOk ? '✓ Confirmed' : `⚠ ${job.material_status ?? 'Pending'}`}
                        </span>
                      </td>
                      <td className="table-cell">
                        {isConfirming ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleRelease(job.job_card_id)}
                              className="px-2 py-1 rounded text-xs bg-brand-600 hover:bg-brand-500 text-white"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setConfirmId(null)}
                              className="px-2 py-1 rounded text-xs text-[--text-muted] hover:text-[--text-primary]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => canRelease && handleRelease(job.job_card_id)}
                            disabled={!canRelease || isReleasing}
                            className={cn(
                              'px-3 py-1 rounded text-xs font-medium transition-colors',
                              canRelease
                                ? 'bg-brand-600 hover:bg-brand-500 text-white'
                                : 'bg-[--bg-elevated] text-[--text-faint] cursor-not-allowed'
                            )}
                            title={
                              !canRelease
                                ? 'Artwork must be Approved and material must be Confirmed before release'
                                : 'Release to floor'
                            }
                          >
                            {isReleasing ? 'Releasing…' : 'Release'}
                          </button>
                        )}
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