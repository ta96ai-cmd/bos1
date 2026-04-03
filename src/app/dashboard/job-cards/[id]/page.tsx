'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Printer } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ClassBadge, StatusBadge } from '@/components/shared/Badges';
import { formatDate, formatDateTime } from '@/lib/utils';
import { StageStatusUpdate } from '@/components/job-cards/StageStatusUpdate';
import { CommentsThread } from '@/components/job-cards/CommentsThread';

export default function JobCardDetailPage() {
  const params = useParams();
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from('job_cards')
        .select(`
          *,
          client:clients(*),
          product_type:product_types(*),
          base_sku:base_skus(*),
          stages:job_card_stages(*),
          comments:job_card_comments(
            comment_id, entry_type, body, status, created_at,
            resolution_note, resolved_at, is_deleted,
            posted_by, resolved_by
          )
        `)
        .eq('job_card_id', params.id)
        .single();
      setJob(data);
      setLoading(false);
    }
    load();
  }, [params.id]);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-[--text-muted]">Loading job card…</p>
    </div>
  );

  if (!job) return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-red-400">Job card not found</p>
    </div>
  );

  const stages = (job.stages ?? []).sort((a: any, b: any) => a.planned_sequence - b.planned_sequence);

  function handlePrintDocket() {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Job Docket — ${job.job_number}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: Arial, sans-serif; font-size: 11px; padding: 16px; color: #000; }
          h1 { font-size: 18px; margin-bottom: 4px; }
          .subtitle { font-size: 12px; color: #555; margin-bottom: 12px; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px; margin-bottom: 12px; }
          .field label { font-size: 9px; text-transform: uppercase; color: #888; display: block; }
          .field span { font-size: 11px; font-weight: 600; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th { background: #f0f0f0; text-align: left; padding: 4px 6px; font-size: 10px; border: 1px solid #ccc; }
          td { padding: 5px 6px; border: 1px solid #ddd; font-size: 10px; }
          .section-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #555; margin: 12px 0 4px; border-bottom: 1px solid #ccc; padding-bottom: 2px; }
          .footer { margin-top: 16px; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; }
          .sign-box { border-top: 1px solid #000; padding-top: 4px; font-size: 9px; color: #888; }
          @media print { body { padding: 8px; } }
        </style>
      </head>
      <body>
        <h1>${job.job_number}</h1>
        <div class="subtitle">${job.client?.name ?? ''} · ${job.product_type?.name ?? ''} ${job.base_sku?.name ? '· ' + job.base_sku.name : ''}</div>
        <div class="grid">
          <div class="field"><label>Delivery Date</label><span>${formatDate(job.delivery_date)}</span></div>
          <div class="field"><label>Ordered Qty</label><span>${job.ordered_quantity?.toLocaleString() ?? '—'}</span></div>
          <div class="field"><label>Client Class</label><span>${job.client_class_at_job ?? '—'}</span></div>
          <div class="field"><label>Material Status</label><span>${job.material_status ?? '—'}</span></div>
          <div class="field"><label>Created</label><span>${formatDate(job.created_at)}</span></div>
          <div class="field"><label>Status</label><span>${job.status}</span></div>
          ${job.floor_notes ? `<div class="field" style="grid-column:span 2"><label>Floor Notes</label><span>${job.floor_notes}</span></div>` : ''}
        </div>
        <div class="section-title">Production Route</div>
        <table>
          <thead>
            <tr><th>#</th><th>Stage</th><th>Status</th><th>Counter</th><th>Sign-off</th></tr>
          </thead>
          <tbody>
            ${stages.map((s: any) => `
              <tr>
                <td>${s.planned_sequence}</td>
                <td>${s.stage_name}</td>
                <td>${s.status}</td>
                <td style="width:70px;">&nbsp;</td>
                <td style="width:80px;">&nbsp;</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="footer">
          <div class="sign-box">Prepared By</div>
          <div class="sign-box">Production Coordinator</div>
          <div class="sign-box">Approved By</div>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 500);
  }
  const comments = (job.comments ?? [])
    .filter((c: any) => !c.is_deleted)
    .sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Link href="/dashboard/job-cards" className="flex items-center gap-1.5 text-xs text-[--text-muted] hover:text-[--text-primary] mb-2">
            <ArrowLeft size={12} /> Back to Job Cards
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold font-mono">{job.job_number}</h1>
            <StatusBadge status={job.status} />
            <ClassBadge cls={job.client_class_at_job} />
          </div>
          <p className="text-sm text-[--text-muted] mt-1">
            {job.client?.name} · {job.product_type?.name}
            {job.base_sku?.name && ` · ${job.base_sku.name}`}
          </p>
        </div>
        <button onClick={handlePrintDocket} className="btn-secondary flex items-center gap-1.5">
  <Printer size={14} /> Print Docket
</button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-4">

          <div className="card p-4">
            <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider mb-3">Job Details</h3>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <Field label="Delivery Date"     value={formatDate(job.delivery_date)} />
              <Field label="Ordered Qty"       value={job.ordered_quantity?.toLocaleString()} />
              <Field label="Current Stage"     value={job.current_stage ?? '—'} />
              <Field label="Material Status"   value={job.material_status ?? '—'} highlight={job.material_status} />
              <Field label="Priority Override" value={job.priority_override ? 'Yes' : 'No'} />
              <Field label="Created"           value={formatDateTime(job.created_at)} />
              <Field label="Released"          value={job.released_at ? formatDateTime(job.released_at) : '—'} />
              <Field label="Dispatched"        value={job.dispatched_at ? formatDateTime(job.dispatched_at) : '—'} />
            </div>
            {job.floor_notes && (
              <div className="mt-3 pt-3 border-t border-[--border]">
                <p className="text-xs text-[--text-muted] mb-1">Floor Notes</p>
                <p className="text-sm">{job.floor_notes}</p>
              </div>
            )}
          </div>

          <div className="card p-4">
            <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider mb-3">Artwork</h3>
            {job.artwork ? (
  <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
    <Field label="File Name"   value={job.artwork.file_name} />
    <Field label="Version"     value={job.artwork.version_number} />
    <Field label="Status"      value={job.artwork.status} highlight={job.artwork.status} />
    <Field label="Approved By" value={job.artwork.approved_by ?? '—'} />
  </div>
) : (
  ['created', 'material_confirmed'].includes(job.status) && (
    <p className="text-sm text-amber-400">⚠ No artwork linked — release will be blocked</p>
  )
)}
          </div>

          <div className="card p-4">
            <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider mb-3">Production Route</h3>
            {stages.length === 0 ? (
              <p className="text-sm text-[--text-faint]">No stages defined</p>
            ) : (
              <StageStatusUpdate
                jobCardId={job.job_card_id}
                stages={stages}
                jobStatus={job.status}
                canUpdate={true}
              />
            )}
          </div>
        </div>

        <div>
          <CommentsThread
            jobCardId={job.job_card_id}
            initialComments={comments}
            canResolve={true}
          />
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, highlight }: { label: string; value: string | undefined; highlight?: string }) {
  const color =
    highlight === 'Approved' || highlight === 'Confirmed' ? 'text-emerald-400' :
    highlight === 'Pending'                               ? 'text-amber-400' :
    highlight === 'On Hold'                               ? 'text-red-400' :
    'text-[--text-primary]';
  return (
    <div>
      <p className="text-xs text-[--text-muted] mb-0.5">{label}</p>
      <p className={`text-sm ${highlight ? color : 'text-[--text-primary]'}`}>{value ?? '—'}</p>
    </div>
  );
}