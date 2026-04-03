'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function NewPurchaseOrderPage() {
  const router = useRouter();
  const supabase = createClient();

  const [vendors, setVendors] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [jobCards, setJobCards] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    vendor_id: '',
    material_id: '',
    job_card_id: '',
    quantity: '',
    required_by_date: '',
  });

  useEffect(() => {
    async function load() {
      const [{ data: v }, { data: m }, { data: j }] = await Promise.all([
        supabase.from('vendors').select('id, name, vendor_type').eq('active', true).order('name'),
        supabase.from('materials').select('id, description, material_type, unit_of_measure').order('description'),
        supabase.from('job_cards').select('job_card_id, job_number, client:clients(name)')
          .not('status', 'in', '("dispatched","invoiced")')
          .order('created_at', { ascending: false })
          .limit(50),
      ]);
      setVendors(v ?? []);
      setMaterials(m ?? []);
      setJobCards(j ?? []);
    }
    load();
  }, []);

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function handleSubmit() {
    if (!form.vendor_id || !form.material_id || !form.quantity || !form.required_by_date) {
      setError('Vendor, material, quantity, and required-by date are required.');
      return;
    }
    setSubmitting(true);
    setError('');

    const { data: { user } } = await supabase.auth.getUser();

    const poNumber = `PO-${Date.now().toString().slice(-6)}`;

    const { error: err } = await supabase.from('purchase_orders').insert({
      po_number: poNumber,
      vendor_id: form.vendor_id,
      material_id: form.material_id,
      job_card_id: form.job_card_id || null,
      quantity: parseFloat(form.quantity),
      required_by_date: form.required_by_date,
      status: 'open',
      created_by: user?.id,
    });

    if (err) {
      setError(err.message);
      setSubmitting(false);
      return;
    }

    router.push('/dashboard/purchase-orders');
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/dashboard/purchase-orders" className="flex items-center gap-1.5 text-xs text-[--text-muted] hover:text-[--text-primary] mb-2">
          <ArrowLeft size={12} /> Back to Purchase Orders
        </Link>
        <h1 className="text-lg font-semibold">New Purchase Order</h1>
        <p className="text-xs text-[--text-muted] mt-0.5">Raise a PO for a material shortage</p>
      </div>

      <div className="card p-5 space-y-4">

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Vendor <span className="text-red-400">*</span></label>
          <select value={form.vendor_id} onChange={e => set('vendor_id', e.target.value)} className="input w-full">
            <option value="">Select vendor…</option>
            {vendors.map(v => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.vendor_type})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Material <span className="text-red-400">*</span></label>
          <select value={form.material_id} onChange={e => set('material_id', e.target.value)} className="input w-full">
            <option value="">Select material…</option>
            {materials.map(m => (
              <option key={m.id} value={m.id}>
                {m.description} — {m.material_type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Quantity <span className="text-red-400">*</span></label>
          <input
            type="number"
            min="0"
            value={form.quantity}
            onChange={e => set('quantity', e.target.value)}
            placeholder="e.g. 500"
            className="input w-full"
          />
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Required By <span className="text-red-400">*</span></label>
          <input
            type="date"
            value={form.required_by_date}
            onChange={e => set('required_by_date', e.target.value)}
            className="input w-full"
          />
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Linked Job Card <span className="text-[--text-faint]">(optional)</span></label>
          <select value={form.job_card_id} onChange={e => set('job_card_id', e.target.value)} className="input w-full">
            <option value="">Not linked to a job card</option>
            {jobCards.map(j => (
              <option key={j.job_card_id} value={j.job_card_id}>
                {j.job_number} — {j.client?.name}
              </option>
            ))}
          </select>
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
            {submitting ? 'Raising PO…' : 'Raise Purchase Order'}
          </button>
          <Link href="/dashboard/purchase-orders" className="btn-secondary px-4">
            Cancel
          </Link>
        </div>
      </div>
    </div>
  );
}