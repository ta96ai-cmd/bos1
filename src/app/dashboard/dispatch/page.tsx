'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { ClassBadge } from '@/components/shared/Badges';
import { formatDate, cn } from '@/lib/utils';
import Link from 'next/link';

export default function DispatchPage() {
  const supabase = createClient();
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dispatching, setDispatching] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [vehicleDetails, setVehicleDetails] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const { data } = await supabase
      .from('job_cards')
      .select(`
        job_card_id, job_number, status, delivery_date, ordered_quantity,
        client_class_at_job, dispatched_at,
        client:clients(id, name, classification),
        product_type:product_types(name)
      `)
      .in('status', ['ready_for_dispatch', 'dispatched'])
      .order('delivery_date', { ascending: true });
    setJobs(data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const ready = jobs.filter(j => j.status === 'ready_for_dispatch');
  const dispatched = jobs.filter(j => j.status === 'dispatched');

  async function handleDispatch(job: any) {
    if (confirmId !== job.job_card_id) {
      setConfirmId(job.job_card_id);
      setVehicleDetails('');
      setError('');
      return;
    }

    setDispatching(job.job_card_id);
    setError('');

    const { data: { user } } = await supabase.auth.getUser();
    const dcNumber = `DC-${Date.now().toString().slice(-6)}`;
    const now = new Date().toISOString();

    // Create Delivery Challan
    const { error: dcErr } = await supabase.from('delivery_challans').insert({
      dc_number: dcNumber,
      job_card_id: job.job_card_id,
      client_id: job.client?.id,
      quantity: job.ordered_quantity,
      dispatch_date: now,
      vehicle_courier: vehicleDetails || null,
      created_by: user?.id,
    });

    if (dcErr) {
      setError(dcErr.message);
      setDispatching(null);
      return;
    }

    // Update job card status to dispatched
    const { error: jobErr } = await supabase
      .from('job_cards')
      .update({
        status: 'dispatched',
        dispatched_at: now,
      })
      .eq('job_card_id', job.job_card_id);

    if (jobErr) {
      setError(jobErr.message);
      setDispatching(null);
      return;
    }

    setConfirmId(null);
    setVehicleDetails('');
    setDispatching(null);
    await load();
  }

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-[--text-muted]">Loading…</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Dispatch</h1>
        <p className="text-xs text-[--text-muted] mt-0.5">
          {ready.length} ready for dispatch · {dispatched.length} recently dispatched
        </p>
      </div>

      {/* Ready for dispatch */}
      <section className="card">
        <div className="px-4 py-3 border-b border-[--border]">
          <h2 className="text-sm font-medium flex items-center gap-2">
            Ready for Dispatch
            <span className="badge bg-green-500/10 text-green-400 border border-green-500/20">
              {ready.length}
            </span>
          </h2>
        </div>
        {ready.length === 0 ? (
          <div className="py-8 text-center text-sm text-[--text-faint]">Nothing ready for dispatch</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[--border]">
                {['Job No', 'Client', 'Class', 'Qty', 'Delivery Date', 'Action'].map(h => (
                  <th key={h} className="table-cell table-header text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ready.map((job: any) => {
                const isConfirming = confirmId === job.job_card_id;
                const isDispatching = dispatching === job.job_card_id;
                return (
                  <>
                    <tr key={job.job_card_id} className="table-row">
                      <td className="table-cell font-mono text-xs text-brand-400">
                        <Link href={`/dashboard/job-cards/${job.job_card_id}`}>{job.job_number}</Link>
                      </td>
                      <td className="table-cell text-sm">{job.client?.name}</td>
                      <td className="table-cell"><ClassBadge cls={job.client_class_at_job} /></td>
                      <td className="table-cell text-sm font-mono">{job.ordered_quantity?.toLocaleString()}</td>
                      <td className="table-cell text-xs text-[--text-muted]">{formatDate(job.delivery_date)}</td>
                      <td className="table-cell">
                        <button
                          onClick={() => handleDispatch(job)}
                          disabled={isDispatching}
                          className="px-3 py-1 rounded text-xs bg-green-600 hover:bg-green-500 text-white transition-colors"
                        >
                          {isDispatching ? 'Dispatching…' : 'Generate Challan & Dispatch'}
                        </button>
                      </td>
                    </tr>
                    {isConfirming && (
                      <tr key={`${job.job_card_id}-confirm`} className="bg-green-500/5">
                        <td colSpan={6} className="px-4 py-3">
                          <div className="flex items-end gap-3 flex-wrap">
                            <div className="flex-1 min-w-48">
                              <label className="text-[10px] text-[--text-muted] mb-1 block">
                                Vehicle / Courier Details <span className="text-[--text-faint]">(optional)</span>
                              </label>
                              <input
                                type="text"
                                value={vehicleDetails}
                                onChange={e => setVehicleDetails(e.target.value)}
                                placeholder="e.g. Bluedart AWB 12345 or vehicle MH02-1234"
                                className="input text-sm py-1 w-full"
                              />
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleDispatch(job)}
                                disabled={isDispatching}
                                className="px-3 py-1.5 rounded text-xs bg-green-600 hover:bg-green-500 text-white transition-colors"
                              >
                                {isDispatching ? 'Dispatching…' : 'Confirm & Generate DC'}
                              </button>
                              <button
                                onClick={() => { setConfirmId(null); setError(''); }}
                                className="px-3 py-1.5 rounded text-xs text-[--text-muted] hover:text-[--text-primary]"
                              >
                                Cancel
                              </button>
                            </div>
                            {error && <p className="text-xs text-red-400 w-full">{error}</p>}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      {/* Dispatched history */}
      <section className="card">
        <div className="px-4 py-3 border-b border-[--border]">
          <h2 className="text-sm font-medium">Dispatch History</h2>
        </div>
        {dispatched.length === 0 ? (
          <div className="py-8 text-center text-sm text-[--text-faint]">No dispatch history</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[--border]">
                {['Job No', 'Client', 'Qty', 'Dispatch Date', 'Invoice'].map(h => (
                  <th key={h} className="table-cell table-header text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dispatched.map((job: any) => (
                <tr key={job.job_card_id} className="table-row">
                  <td className="table-cell font-mono text-xs text-brand-400">
                    <Link href={`/dashboard/job-cards/${job.job_card_id}`}>{job.job_number}</Link>
                  </td>
                  <td className="table-cell text-sm">{job.client?.name}</td>
                  <td className="table-cell text-sm font-mono">{job.ordered_quantity?.toLocaleString()}</td>
                  <td className="table-cell text-xs text-[--text-muted]">
                    {formatDate(job.dispatched_at)}
                  </td>
                  <td className="table-cell">
                    <span className="text-xs text-emerald-400">✓ Triggered</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}