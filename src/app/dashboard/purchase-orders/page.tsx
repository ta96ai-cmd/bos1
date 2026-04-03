'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, AlertCircle, CheckCircle } from 'lucide-react';
import { formatDate, cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';

export default function PurchaseOrdersPage() {
  const supabase = createClient();
  const [pos, setPos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [grnForm, setGrnForm] = useState({ quantity_received: '', discrepancy_note: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    const { data } = await supabase
      .from('purchase_orders')
      .select(`
        *,
        material:materials(material_code, description, material_type),
        vendor:vendors(name, vendor_type),
        job_card:job_cards(job_number)
      `)
      .order('created_at', { ascending: false });
    setPos(data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const open = pos.filter(p => p.status === 'Open');
  const overduePos = open.filter(p => p.required_by_date && new Date(p.required_by_date) < new Date());

  async function handleConfirmGRN(po: any) {
    if (!grnForm.quantity_received) {
      setError('Quantity received is required.');
      return;
    }
    setSubmitting(true);
    setError('');

    const { data: { user } } = await supabase.auth.getUser();
    const qtyReceived = parseFloat(grnForm.quantity_received);
    const hasDiscrepancy = qtyReceived !== po.quantity;

    // Insert GRN
    const { error: grnErr } = await supabase.from('grns').insert({
  grn_number: `GRN-${Date.now().toString().slice(-6)}`,
  po_id: po.po_id,
  quantity_ordered: po.quantity,
  quantity_received: qtyReceived,
  discrepancy_note: grnForm.discrepancy_note || (hasDiscrepancy ? `Expected ${po.quantity}, received ${qtyReceived}` : null),
  received_by: user?.id,
});

    if (grnErr) {
      setError(grnErr.message);
      setSubmitting(false);
      return;
    }

    // Update PO status
    await supabase
      .from('purchase_orders')
      .update({ status: hasDiscrepancy ? 'partial' : 'received' })
      .eq('po_id', po.po_id);

    // If linked to a job card, update material status to Confirmed
    if (po.job_card_id && !hasDiscrepancy) {
      await supabase
        .from('job_cards')
        .update({ material_status: 'Confirmed' })
        .eq('job_card_id', po.job_card_id);
    }

    setConfirmingId(null);
    setGrnForm({ quantity_received: '', discrepancy_note: '' });
    setSubmitting(false);
    await load();
  }

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-[--text-muted]">Loading…</p>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Purchase Orders</h1>
          <p className="text-xs text-[--text-muted] mt-0.5">
            {open.length} open · {overduePos.length} overdue
          </p>
        </div>
        <Link href="/dashboard/purchase-orders/new" className="btn-primary flex items-center gap-1.5">
          <Plus size={14} /> New PO
        </Link>
      </div>

      {overduePos.length > 0 && (
        <div className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-md text-xs text-red-400">
          <AlertCircle size={13} />
          {overduePos.length} purchase order{overduePos.length > 1 ? 's are' : ' is'} past required-by date
        </div>
      )}

      <div className="card overflow-hidden">
        {pos.length === 0 ? (
          <div className="py-12 text-center text-sm text-[--text-faint]">No purchase orders yet</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[--border]">
                {['PO Number', 'Material', 'Vendor', 'Qty', 'Required By', 'Job Card', 'Status', 'Action'].map(h => (
                  <th key={h} className="table-cell table-header text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pos.map((po: any) => {
                const overdue = po.status === 'open'
                  && po.required_by_date
                  && new Date(po.required_by_date) < new Date();
                const isConfirming = confirmingId === po.po_id;

                return (
                  <>
                    <tr
                      key={po.po_id}
                      className={cn('table-row', overdue && 'border-l-2 border-l-red-500')}
                    >
                      <td className="table-cell font-mono text-xs text-brand-400">{po.po_number}</td>
                      <td className="table-cell text-sm">
                        {po.material?.description ?? '—'}
                        {po.material?.material_code && (
                          <span className="text-xs text-[--text-faint] ml-1">{po.material.material_code}</span>
                        )}
                      </td>
                      <td className="table-cell text-sm">{po.vendor?.name ?? '—'}</td>
                      <td className="table-cell text-sm font-mono">{po.quantity}</td>
                      <td className="table-cell">
                        <span className={cn('text-xs', overdue ? 'text-red-400' : 'text-[--text-muted]')}>
                          {formatDate(po.required_by_date)}
                          {overdue && ' ⚠'}
                        </span>
                      </td>
                      <td className="table-cell">
                        {po.job_card ? (
                          <Link
                            href={`/dashboard/job-cards/${po.job_card_id}`}
                            className="text-xs text-brand-400 hover:underline font-mono"
                          >
                            {po.job_card.job_number}
                          </Link>
                        ) : '—'}
                      </td>
                      <td className="table-cell">
                        <span className={cn('badge',
                          po.status === 'open'     ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                          po.status === 'received' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          po.status === 'partial'  ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                          'bg-gray-500/10 text-gray-400 border border-gray-500/20'
                        )}>
                          {po.status}
                        </span>
                      </td>
                      <td className="table-cell">
                        {po.status === 'open' && (
                          <button
                            onClick={() => {
                              setConfirmingId(isConfirming ? null : po.po_id);
                              setGrnForm({ quantity_received: String(po.quantity), discrepancy_note: '' });
                              setError('');
                            }}
                            className="flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 transition-colors"
                          >
                            <CheckCircle size={11} /> Confirm Receipt
                          </button>
                        )}
                      </td>
                    </tr>

                    {isConfirming && (
                      <tr key={`${po.po_id}-grn`} className="bg-emerald-500/5">
                        <td colSpan={8} className="px-4 py-3">
                          <div className="flex items-end gap-3 flex-wrap">
                            <div>
                              <label className="text-[10px] text-[--text-muted] mb-1 block">Quantity Received <span className="text-red-400">*</span></label>
                              <input
                                type="number"
                                value={grnForm.quantity_received}
                                onChange={e => setGrnForm(f => ({ ...f, quantity_received: e.target.value }))}
                                className="input text-sm py-1 w-32"
                                min="0"
                              />
                            </div>
                            <div className="flex-1 min-w-48">
                              <label className="text-[10px] text-[--text-muted] mb-1 block">Discrepancy Note <span className="text-[--text-faint]">(optional)</span></label>
                              <input
                                type="text"
                                value={grnForm.discrepancy_note}
                                onChange={e => setGrnForm(f => ({ ...f, discrepancy_note: e.target.value }))}
                                placeholder="Note any issues with received material…"
                                className="input text-sm py-1 w-full"
                              />
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleConfirmGRN(po)}
                                disabled={submitting}
                                className="px-3 py-1.5 rounded text-xs bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                              >
                                {submitting ? 'Saving…' : 'Confirm GRN'}
                              </button>
                              <button
                                onClick={() => { setConfirmingId(null); setError(''); }}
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
      </div>
    </div>
  );
}