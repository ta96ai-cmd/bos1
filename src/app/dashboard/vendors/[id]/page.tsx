'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Pencil, Check, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatDate, cn } from '@/lib/utils';

export default function VendorDetailPage() {
  const params = useParams();
  const supabase = createClient();
  const [vendor, setVendor] = useState<any>(null);
  const [pos, setPos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    async function load() {
      const [{ data: v }, { data: p }] = await Promise.all([
        supabase.from('vendors').select('*').eq('id', params.id).single(),
        supabase
          .from('purchase_orders')
          .select('po_id, po_number, status, quantity, required_by_date, created_at, material:materials(description)')
          .eq('vendor_id', params.id)
          .order('created_at', { ascending: false })
          .limit(20),
      ]);
      setVendor(v);
      setForm(v ?? {});
      setPos(p ?? []);
      setLoading(false);
    }
    load();
  }, [params.id]);

  async function handleSave() {
    setSaving(true);
    await supabase
      .from('vendors')
      .update({
        name: form.name,
        vendor_type: form.vendor_type,
        contact_phone: form.contact_phone,
        address: form.address,
        material_types_supplied: form.material_types_supplied,
        standard_lead_time_days: form.standard_lead_time_days,
        active: form.active,
      })
      .eq('id', params.id);
    setVendor(form);
    setEditing(false);
    setSaving(false);
  }

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-[--text-muted]">Loading…</p>
    </div>
  );

  if (!vendor) return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-red-400">Vendor not found</p>
    </div>
  );

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/dashboard/vendors" className="flex items-center gap-1.5 text-xs text-[--text-muted] hover:text-[--text-primary] mb-2">
            <ArrowLeft size={12} /> Back to Vendors
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold">{vendor.name}</h1>
            <span className={cn('badge',
              vendor.vendor_type?.toLowerCase() === 'regular'
                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
            )}>
              {vendor.vendor_type}
            </span>
            <span className={cn('badge', vendor.active
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              : 'bg-gray-500/10 text-gray-400 border border-gray-500/20'
            )}>
              {vendor.active ? 'Active' : 'Inactive'}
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
            <button onClick={() => { setEditing(false); setForm(vendor); }} className="btn-secondary flex items-center gap-1.5">
              <X size={13} /> Cancel
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Vendor Details */}
        <div className="col-span-2 card p-4 space-y-4">
          <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider">Vendor Details</h3>
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <EditField label="Name" value={form.name} editing={editing}
              onChange={v => setForm((f: any) => ({ ...f, name: v }))} />
            <div>
              <p className="text-xs text-[--text-muted] mb-1">Vendor Type</p>
              {editing ? (
                <select
                  value={form.vendor_type}
                  onChange={e => setForm((f: any) => ({ ...f, vendor_type: e.target.value }))}
                  className="input text-sm py-1"
                >
                  <option value="Regular">Regular</option>
                  <option value="Spot">Spot</option>
                </select>
              ) : (
                <p className="text-sm">{vendor.vendor_type}</p>
              )}
            </div>
            <EditField label="Contact Phone" value={form.contact_phone} editing={editing}
              onChange={v => setForm((f: any) => ({ ...f, contact_phone: v }))} />
            <div>
              <p className="text-xs text-[--text-muted] mb-1">Standard Lead Time</p>
              {editing ? (
                <input
                  type="number"
                  value={form.standard_lead_time_days ?? ''}
                  onChange={e => setForm((f: any) => ({ ...f, standard_lead_time_days: e.target.value }))}
                  className="input text-sm py-1 w-full"
                />
              ) : (
                <p className="text-sm">{vendor.standard_lead_time_days ? `${vendor.standard_lead_time_days} days` : '—'}</p>
              )}
            </div>
            <EditField label="Materials Supplied" value={form.material_types_supplied} editing={editing}
              onChange={v => setForm((f: any) => ({ ...f, material_types_supplied: v }))} />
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
                <span className={cn('badge', vendor.active
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-gray-500/10 text-gray-400 border border-gray-500/20'
                )}>
                  {vendor.active ? 'Active' : 'Inactive'}
                </span>
              )}
            </div>
            <div className="col-span-2">
              <EditField label="Address" value={form.address} editing={editing}
                onChange={v => setForm((f: any) => ({ ...f, address: v }))} textarea />
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="space-y-3">
          <div className="card p-4">
            <p className="text-xs text-[--text-muted] mb-1">Total POs</p>
            <p className="text-2xl font-semibold">{pos.length}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-[--text-muted] mb-1">Open POs</p>
            <p className="text-2xl font-semibold">{pos.filter(p => p.status === 'open').length}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-[--text-muted] mb-1">Vendor Since</p>
            <p className="text-sm">{formatDate(vendor.created_at)}</p>
          </div>
        </div>
      </div>

      {/* PO History */}
      <div className="card overflow-hidden">
        <div className="px-4 py-3 border-b border-[--border]">
          <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider">Purchase Order History</h3>
        </div>
        {pos.length === 0 ? (
          <div className="py-10 text-center text-sm text-[--text-faint]">No purchase orders yet</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[--border]">
                {['PO Number', 'Material', 'Qty', 'Required By', 'Status', 'Created'].map(h => (
                  <th key={h} className="table-cell table-header text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pos.map(po => (
                <tr key={po.po_id} className="table-row">
                  <td className="table-cell font-mono text-xs text-brand-400">
  <Link href="/dashboard/purchase-orders" className="hover:underline">
    {po.po_number}
  </Link>
</td>
                  <td className="table-cell text-sm text-[--text-muted]">{po.material?.description ?? '—'}</td>
                  <td className="table-cell text-sm font-mono">{po.quantity}</td>
                  <td className="table-cell text-xs text-[--text-muted]">{formatDate(po.required_by_date)}</td>
                  <td className="table-cell">
                    <span className={cn('badge',
                      po.status === 'open'     ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                      po.status === 'received' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                      'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                    )}>
                      {po.status}
                    </span>
                  </td>
                  <td className="table-cell text-xs text-[--text-faint]">{formatDate(po.created_at)}</td>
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