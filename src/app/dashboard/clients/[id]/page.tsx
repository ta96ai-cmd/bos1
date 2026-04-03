'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Pencil, Check, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ClassBadge, StatusBadge } from '@/components/shared/Badges';
import { formatDate, formatDateTime, cn } from '@/lib/utils';

export default function ClientDetailPage() {
  const params = useParams();
  const supabase = createClient();
  const [client, setClient] = useState<any>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    async function load() {
      const [{ data: c }, { data: j }] = await Promise.all([
        supabase.from('clients').select('*').eq('id', params.id).single(),
        supabase
          .from('job_cards')
          .select('job_card_id, job_number, status, delivery_date, created_at, product_type:product_types(name)')
          .eq('client_id', params.id)
          .order('created_at', { ascending: false })
          .limit(20),
      ]);
      setClient(c);
      setForm(c ?? {});
      setJobs(j ?? []);
      setLoading(false);
    }
    load();
  }, [params.id]);

  async function handleSave() {
    setSaving(true);
    await supabase
      .from('clients')
      .update({
        name: form.name,
        classification: form.classification,
        gst_number: form.gst_number,
        payment_terms: form.payment_terms,
        contact_phone: form.contact_phone,
        billing_address: form.billing_address,
        active: form.active,
      })
      .eq('id', params.id);
    setClient(form);
    setEditing(false);
    setSaving(false);
  }

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-[--text-muted]">Loading…</p>
    </div>
  );

  if (!client) return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-red-400">Client not found</p>
    </div>
  );

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/dashboard/clients" className="flex items-center gap-1.5 text-xs text-[--text-muted] hover:text-[--text-primary] mb-2">
            <ArrowLeft size={12} /> Back to Clients
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold">{client.name}</h1>
            <ClassBadge cls={client.classification} />
            <span className={cn('badge', client.active
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              : 'bg-gray-500/10 text-gray-400 border border-gray-500/20'
            )}>
              {client.active ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
        {!editing ? (
          <button onClick={() => setEditing(true)} className="btn-secondary flex items-center gap-1.5">
            <Pencil size={13} /> Edit
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-1.5">
              <Check size={13} /> {saving ? 'Saving…' : 'Save'}
            </button>
            <button onClick={() => { setEditing(false); setForm(client); }} className="btn-secondary flex items-center gap-1.5">
              <X size={13} /> Cancel
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Client Details */}
        <div className="col-span-2 card p-4 space-y-4">
          <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider">Client Details</h3>
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <EditField label="Name" value={form.name} editing={editing}
              onChange={v => setForm((f: any) => ({ ...f, name: v }))} />
            <div>
              <p className="text-xs text-[--text-muted] mb-1">Classification</p>
              {editing ? (
                <select
                  value={form.classification}
                  onChange={e => setForm((f: any) => ({ ...f, classification: e.target.value }))}
                  className="input text-sm py-1"
                >
                  <option value="A">A — Priority</option>
                  <option value="B">B — Standard</option>
                  <option value="C">C — Low priority</option>
                </select>
              ) : (
                <ClassBadge cls={client.classification} />
              )}
            </div>
            <EditField label="GST Number" value={form.gst_number} editing={editing}
              onChange={v => setForm((f: any) => ({ ...f, gst_number: v }))} />
            <EditField label="Payment Terms" value={form.payment_terms} editing={editing}
              onChange={v => setForm((f: any) => ({ ...f, payment_terms: v }))} />
            <EditField label="Contact Phone" value={form.contact_phone} editing={editing}
              onChange={v => setForm((f: any) => ({ ...f, contact_phone: v }))} />
            <div>
              <p className="text-xs text-[--text-muted] mb-1">Status</p>
              {editing ? (
                <select
                  value={form.active ? 'active' : 'inactive'}
                  onChange={e => setForm((f: any) => ({ ...f, active: e.target.value === 'active' }))}
                  className="input text-sm py-1"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              ) : (
                <span className={cn('badge', client.active
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-gray-500/10 text-gray-400 border border-gray-500/20'
                )}>
                  {client.active ? 'Active' : 'Inactive'}
                </span>
              )}
            </div>
            <div className="col-span-2">
              <EditField label="Billing Address" value={form.billing_address} editing={editing}
                onChange={v => setForm((f: any) => ({ ...f, billing_address: v }))} textarea />
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="space-y-3">
          <div className="card p-4">
            <p className="text-xs text-[--text-muted] mb-1">Total Jobs</p>
            <p className="text-2xl font-semibold">{jobs.length}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-[--text-muted] mb-1">Active Jobs</p>
            <p className="text-2xl font-semibold">
              {jobs.filter(j => !['dispatched', 'invoiced'].includes(j.status)).length}
            </p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-[--text-muted] mb-1">Client Since</p>
            <p className="text-sm">{formatDate(client.created_at)}</p>
          </div>
        </div>
      </div>

      {/* Job History */}
      <div className="card overflow-hidden">
        <div className="px-4 py-3 border-b border-[--border]">
          <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider">Job History</h3>
        </div>
        {jobs.length === 0 ? (
          <div className="py-10 text-center text-sm text-[--text-faint]">No jobs yet</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[--border]">
                {['Job Number', 'Product Type', 'Status', 'Delivery Date', 'Created'].map(h => (
                  <th key={h} className="table-cell table-header text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {jobs.map(job => (
                <tr key={job.job_card_id} className="table-row">
                  <td className="table-cell">
                    <Link href={`/dashboard/job-cards/${job.job_card_id}`} className="font-mono text-xs text-brand-400 hover:underline">
                      {job.job_number}
                    </Link>
                  </td>
                  <td className="table-cell text-sm text-[--text-muted]">{job.product_type?.name ?? '—'}</td>
                  <td className="table-cell"><StatusBadge status={job.status} /></td>
                  <td className="table-cell text-sm text-[--text-muted]">{formatDate(job.delivery_date)}</td>
                  <td className="table-cell text-xs text-[--text-faint]">{formatDate(job.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function EditField({
  label, value, editing, onChange, textarea
}: {
  label: string;
  value: string;
  editing: boolean;
  onChange: (v: string) => void;
  textarea?: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-[--text-muted] mb-1">{label}</p>
      {editing ? (
        textarea ? (
          <textarea
            value={value ?? ''}
            onChange={e => onChange(e.target.value)}
            className="input text-sm py-1 w-full resize-none"
            rows={3}
          />
        ) : (
          <input
            type="text"
            value={value ?? ''}
            onChange={e => onChange(e.target.value)}
            className="input text-sm py-1 w-full"
          />
        )
      ) : (
        <p className="text-sm text-[--text-primary]">{value ?? '—'}</p>
      )}
    </div>
  );
}