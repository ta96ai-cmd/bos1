'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function NewVendorPage() {
  const router = useRouter();
  const supabase = createClient();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    vendor_type: 'Regular',
    contact_phone: '',
    address: '',
    material_types_supplied: '',
    standard_lead_time_days: '',
  });

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function handleSubmit() {
    if (!form.name.trim()) {
      setError('Vendor name is required.');
      return;
    }
    setSubmitting(true);
    setError('');

    const { error: err } = await supabase.from('vendors').insert({
      name: form.name.trim(),
      vendor_type: form.vendor_type,
      contact_phone: form.contact_phone || null,
      address: form.address || null,
      material_types_supplied: form.material_types_supplied || null,
      standard_lead_time_days: form.standard_lead_time_days
        ? parseInt(form.standard_lead_time_days)
        : null,
      active: true,
    });

    if (err) {
      setError(err.message);
      setSubmitting(false);
      return;
    }

    router.push('/dashboard/vendors');
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/dashboard/vendors" className="flex items-center gap-1.5 text-xs text-[--text-muted] hover:text-[--text-primary] mb-2">
          <ArrowLeft size={12} /> Back to Vendors
        </Link>
        <h1 className="text-lg font-semibold">New Vendor</h1>
        <p className="text-xs text-[--text-muted] mt-0.5">Add a new supplier to the system</p>
      </div>

      <div className="card p-5 space-y-4">

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Vendor Name <span className="text-red-400">*</span></label>
          <input
            type="text"
            value={form.name}
            onChange={e => set('name', e.target.value)}
            placeholder="e.g. Star Paper Mills"
            className="input w-full"
          />
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Vendor Type <span className="text-red-400">*</span></label>
          <select value={form.vendor_type} onChange={e => set('vendor_type', e.target.value)} className="input w-full">
            <option value="Regular">Regular — standing supplier with agreed pricing</option>
            <option value="Spot">Spot — used for urgent or non-standard requirements</option>
          </select>
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Contact Phone <span className="text-[--text-faint]">(optional)</span></label>
          <input
            type="text"
            value={form.contact_phone}
            onChange={e => set('contact_phone', e.target.value)}
            placeholder="e.g. 9876543210"
            className="input w-full"
          />
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Materials Supplied <span className="text-[--text-faint]">(optional)</span></label>
          <input
            type="text"
            value={form.material_types_supplied}
            onChange={e => set('material_types_supplied', e.target.value)}
            placeholder="e.g. Art Card, Art Paper, Duplex Board"
            className="input w-full"
          />
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Standard Lead Time (days) <span className="text-[--text-faint]">(optional)</span></label>
          <input
            type="number"
            min="0"
            value={form.standard_lead_time_days}
            onChange={e => set('standard_lead_time_days', e.target.value)}
            placeholder="e.g. 3"
            className="input w-full"
          />
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Address <span className="text-[--text-faint]">(optional)</span></label>
          <textarea
            value={form.address}
            onChange={e => set('address', e.target.value)}
            placeholder="Vendor address…"
            rows={3}
            className="input w-full resize-none"
          />
        </div>

        {error && (
          <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded px-3 py-2">{error}</p>
        )}

        <div className="flex gap-3 pt-2">
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="btn-primary px-6"
          >
            {submitting ? 'Creating…' : 'Create Vendor'}
          </button>
          <Link href="/dashboard/vendors" className="btn-secondary px-4">
            Cancel
          </Link>
        </div>
      </div>
    </div>
  );
}