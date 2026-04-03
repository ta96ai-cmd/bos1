'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { formatDateTime, cn } from '@/lib/utils';

export default function AlertsPage() {
  const searchParams = useSearchParams();
  const type = searchParams.get('type');
  const supabase = createClient();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      let query = supabase
        .from('job_card_comments')
        .select(`
          *,
          job_card:job_cards(job_card_id, job_number, client_class_at_job,
            client:clients(name))
        `)
        .in('entry_type', ['flag', 'escalation'])
        .eq('status', 'open')
        .eq('is_deleted', false)
        .order('created_at', { ascending: true });

      if (type === 'flag') query = query.eq('entry_type', 'flag');
      if (type === 'escalation') query = query.eq('entry_type', 'escalation');

      const { data } = await query;
      setAlerts(data ?? []);
      setLoading(false);
    }
    load();
  }, [type]);

  const escalations = alerts.filter(a => a.entry_type === 'escalation');
  const flags = alerts.filter(a => a.entry_type === 'flag');

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-[--text-muted]">Loading alerts…</p>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Alerts</h1>
          <p className="text-xs text-[--text-muted] mt-0.5">
            {escalations.length} escalation{escalations.length !== 1 ? 's' : ''} · {flags.length} flag{flags.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-2">
          {[
            { label: 'All', href: '/dashboard/alerts' },
            { label: 'Escalations', href: '/dashboard/alerts?type=escalation' },
            { label: 'Flags', href: '/dashboard/alerts?type=flag' },
          ].map(f => (
            <Link
              key={f.label}
              href={f.href}
              className={cn(
                'px-3 py-1 rounded-full text-xs border transition-colors',
                (!type && f.label === 'All') || type === f.label.toLowerCase().replace('s', '')
                  ? 'bg-brand-600/15 text-brand-400 border-brand-600/30'
                  : 'border-[--border] text-[--text-muted] hover:text-[--text-primary]'
              )}
            >
              {f.label}
            </Link>
          ))}
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className="card py-16 text-center">
          <p className="text-sm text-[--text-faint]">No open alerts</p>
          <p className="text-xs text-[--text-faint] mt-1">The floor is clean.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {alerts.map(alert => (
            <div
              key={alert.comment_id}
              className={cn(
                'card p-4 border-l-2',
                alert.entry_type === 'escalation' ? 'border-l-red-500' : 'border-l-amber-500'
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={cn(
                      'text-xs font-medium uppercase',
                      alert.entry_type === 'escalation' ? 'text-red-400' : 'text-amber-400'
                    )}>
                      {alert.entry_type}
                    </span>
                    {alert.job_card && (
                      <>
                        <span className="text-[--text-faint]">·</span>
                        <Link
                          href={`/dashboard/job-cards/${alert.job_card.job_card_id}`}
                          className="font-mono text-xs text-brand-400 hover:underline"
                        >
                          {alert.job_card.job_number}
                        </Link>
                        <span className="text-xs text-[--text-muted]">{alert.job_card.client?.name}</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-[--text-primary] mb-1">{alert.body}</p>
                  <p className="text-xs text-[--text-faint]">{formatDateTime(alert.created_at)}</p>
                </div>
                {alert.job_card && (
                  <Link
                    href={`/dashboard/job-cards/${alert.job_card.job_card_id}`}
                    className="btn-secondary text-xs px-3 py-1.5 flex-shrink-0"
                  >
                    View Job
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}