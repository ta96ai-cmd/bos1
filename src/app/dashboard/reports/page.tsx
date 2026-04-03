'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDate, cn } from '@/lib/utils';
import { ClassBadge, StatusBadge } from '@/components/shared/Badges';
import Link from 'next/dist/client/link';

export default function ReportsPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalJobs: 0,
    dispatched: 0,
    inProgress: 0,
    atRisk: 0,
    totalClients: 0,
    totalPos: 0,
    openPos: 0,
  });
  const [recentJobs, setRecentJobs] = useState<any[]>([]);
  const [clientActivity, setClientActivity] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      const [
        { data: jobs },
        { data: clients },
        { data: pos },
      ] = await Promise.all([
        supabase.from('job_cards').select(`
          job_card_id, job_number, status, delivery_date, created_at,
          client_class_at_job, dispatched_at,
          client:clients(name, classification),
          product_type:product_types(name)
        `).order('created_at', { ascending: false }),
        supabase.from('clients').select('id, name, classification, active'),
        supabase.from('purchase_orders').select('po_id, status, created_at'),
      ]);

      const allJobs = jobs ?? [];
      const allPos = pos ?? [];

      setStats({
        totalJobs: allJobs.length,
        dispatched: allJobs.filter(j => j.status === 'dispatched').length,
        inProgress: allJobs.filter(j => ['in_progress', 'released', 'qc', 'packing'].includes(j.status)).length,
        atRisk: 0,
        totalClients: (clients ?? []).length,
        totalPos: allPos.length,
        openPos: allPos.filter(p => p.status === 'open').length,
      });

      setRecentJobs(allJobs.slice(0, 10));

      // Client activity — count jobs per client
      const clientMap: Record<string, { name: string; classification: string; count: number; dispatched: number }> = {};
      for (const job of allJobs) {
        const clientName = (job.client as any)?.name;
        const clientClass = (job.client as any)?.classification;
        if (!clientName) continue;
        if (!clientMap[clientName]) {
          clientMap[clientName] = { name: clientName, classification: clientClass, count: 0, dispatched: 0 };
        }
        clientMap[clientName].count++;
        if (job.status === 'dispatched') clientMap[clientName].dispatched++;
      }
      setClientActivity(Object.values(clientMap).sort((a, b) => b.count - a.count));
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-[--text-muted]">Loading reports…</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Reports</h1>
        <p className="text-xs text-[--text-muted] mt-0.5">Operations summary</p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total Jobs', value: stats.totalJobs, color: 'text-[--text-primary]' },
          { label: 'Dispatched', value: stats.dispatched, color: 'text-emerald-400' },
          { label: 'Active on Floor', value: stats.inProgress, color: 'text-brand-400' },
          { label: 'Total Clients', value: stats.totalClients, color: 'text-[--text-primary]' },
          { label: 'Total POs', value: stats.totalPos, color: 'text-[--text-primary]' },
          { label: 'Open POs', value: stats.openPos, color: 'text-amber-400' },
          { label: 'On-Time Rate', value: stats.totalJobs > 0 ? `${Math.round((stats.dispatched / stats.totalJobs) * 100)}%` : '—', color: 'text-emerald-400' },
          { label: 'Completion Rate', value: stats.totalJobs > 0 ? `${Math.round(((stats.dispatched) / stats.totalJobs) * 100)}%` : '—', color: 'text-brand-400' },
        ].map(s => (
          <div key={s.label} className="card p-4">
            <p className="text-xs text-[--text-muted] mb-1">{s.label}</p>
            <p className={`text-2xl font-semibold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Recent Jobs */}
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-[--border]">
            <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider">Recent Jobs</h3>
          </div>
          {recentJobs.length === 0 ? (
            <div className="py-8 text-center text-sm text-[--text-faint]">No jobs yet</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[--border]">
                  {['Job', 'Client', 'Status', 'Delivery'].map(h => (
                    <th key={h} className="table-cell table-header text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentJobs.map(job => (
                  <tr key={job.job_card_id} className="table-row">
                    <td className="table-cell font-mono text-xs text-brand-400"><Link href={`/dashboard/job-cards/${job.job_card_id}`} className="hover:underline">{job.job_number}</Link></td>
                    <td className="table-cell text-xs text-[--text-muted]">{(job.client as any)?.name ?? '—'}</td>
                    <td className="table-cell"><StatusBadge status={job.status} /></td>
                    <td className="table-cell text-xs text-[--text-muted]">{formatDate(job.delivery_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Client Activity */}
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-[--border]">
            <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider">Client Activity</h3>
          </div>
          {clientActivity.length === 0 ? (
            <div className="py-8 text-center text-sm text-[--text-faint]">No data yet</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[--border]">
                  {['Client', 'Class', 'Total Jobs', 'Dispatched'].map(h => (
                    <th key={h} className="table-cell table-header text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {clientActivity.map(c => (
                  <tr key={c.name} className="table-row">
                    <td className="table-cell text-sm">{c.name}</td>
                    <td className="table-cell"><ClassBadge cls={c.classification} /></td>
                    <td className="table-cell text-sm font-mono">{c.count}</td>
                    <td className="table-cell text-sm font-mono text-emerald-400">{c.dispatched}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Status breakdown */}
      <div className="card p-4">
        <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider mb-4">Job Status Breakdown</h3>
        <div className="flex gap-4 flex-wrap">
          {[
            { status: 'created', label: 'Created' },
            { status: 'material_confirmed', label: 'Material Confirmed' },
            { status: 'released', label: 'Released' },
            { status: 'in_progress', label: 'In Progress' },
            { status: 'qc', label: 'QC' },
            { status: 'packing', label: 'Packing' },
            { status: 'ready_for_dispatch', label: 'Ready for Dispatch' },
            { status: 'dispatched', label: 'Dispatched' },
          ].map(({ status, label }) => {
            const count = recentJobs.filter(j => j.status === status).length;
            return (
              <div key={status} className="flex items-center gap-2">
                <StatusBadge status={status} />
                <span className="text-sm font-mono text-[--text-muted]">{count}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}