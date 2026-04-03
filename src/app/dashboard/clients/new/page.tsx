'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function NewClientPage() {
  const router = useRouter();
  const supabase = createClient();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    classification: 'B',
    gst_number: '',
    payment_terms: '',
    contact_phone: '',
    billing_address: '',
  });

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function handleSubmit() {
    if (!form.name.trim()) {
      setError('Client name is required.');
      return;
    }
    setSubmitting(true);
    setError('');

    const { error: err } = await supabase.from('clients').insert({
      name: form.name.trim(),
      classification: form.classification,
      gst_number: form.gst_number || null,
      payment_terms: form.payment_terms || null,
      contact_phone: form.contact_phone || null,
      billing_address: form.billing_address || null,
      active: true,
    });

    if (err) {
      setError(err.message);
      setSubmitting(false);
      return;
    }

    router.push('/dashboard/clients');
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/dashboard/clients" className="flex items-center gap-1.5 text-xs text-[--text-muted] hover:text-[--text-primary] mb-2">
          <ArrowLeft size={12} /> Back to Clients
        </Link>
        <h1 className="text-lg font-semibold">New Client</h1>
        <p className="text-xs text-[--text-muted] mt-0.5">Add a new client to the system</p>
      </div>

      <div className="card p-5 space-y-4">

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Client Name <span className="text-red-400">*</span></label>
          <input
            type="text"
            value={form.name}
            onChange={e => set('name', e.target.value)}
            placeholder="e.g. Acme Packaging Ltd"
            className="input w-full"
          />
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Classification <span className="text-red-400">*</span></label>
          <select value={form.classification} onChange={e => set('classification', e.target.value)} className="input w-full">
            <option value="A">A — Priority client</option>
            <option value="B">B — Standard client (default)</option>
            <option value="C">C — Low priority</option>
          </select>
          <p className="text-[10px] text-[--text-faint] mt-1">Default is B. Only Owner can change to A or C after creation.</p>
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">GST Number <span className="text-[--text-faint]">(optional)</span></label>
          <input
            type="text"
            value={form.gst_number}
            onChange={e => set('gst_number', e.target.value)}
            placeholder="e.g. 27AAPFU0939F1ZV"
            className="input w-full"
          />
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Payment Terms <span className="text-[--text-faint]">(optional)</span></label>
          <input
            type="text"
            value={form.payment_terms}
            onChange={e => set('payment_terms', e.target.value)}
            placeholder="e.g. 30 days, Advance, COD"
            className="input w-full"
          />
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
          <label className="text-xs text-[--text-muted] mb-1 block">Billing Address <span className="text-[--text-faint]">(optional)</span></label>
          <textarea
            value={form.billing_address}
            onChange={e => set('billing_address', e.target.value)}
            placeholder="Full billing address…"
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
            {submitting ? 'Creating…' : 'Create Client'}
          </button>
          <Link href="/dashboard/clients" className="btn-secondary px-4">
            Cancel
          </Link>
        </div>
      </div>
    </div>
  );
}