'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function NewSalesOrderPage() {
  const router = useRouter();
  const supabase = createClient();

  const [clients, setClients] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    client_id: '',
    product_description: '',
    quantity: '',
    delivery_expectation: '',
    special_instructions: '',
  });

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('clients')
        .select('id, name, classification')
        .eq('active', true)
        .order('classification')
        .order('name');
      setClients(data ?? []);
    }
    load();
  }, []);

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function handleSubmit() {
    if (!form.client_id || !form.product_description || !form.quantity || !form.delivery_expectation) {
      setError('Client, product description, quantity, and delivery expectation are required.');
      return;
    }
    setSubmitting(true);
    setError('');

    const { data: { user } } = await supabase.auth.getUser();

    const { error: err } = await supabase.from('sales_orders').insert({
  so_number: `SO-${Date.now().toString().slice(-6)}`,
  client_id: form.client_id,
  product_description: form.product_description.trim(),
  quantity: parseInt(form.quantity),
  delivery_expectation: form.delivery_expectation,
  special_instructions: form.special_instructions || null,
  created_by: user?.id,
});
    if (err) {
      setError(err.message);
      setSubmitting(false);
      return;
    }

    router.push('/dashboard/sales-orders');
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/dashboard/sales-orders" className="flex items-center gap-1.5 text-xs text-[--text-muted] hover:text-[--text-primary] mb-2">
          <ArrowLeft size={12} /> Back to Sales Orders
        </Link>
        <h1 className="text-lg font-semibold">New Sales Order</h1>
        <p className="text-xs text-[--text-muted] mt-0.5">Create an SO from WhatsApp order information</p>
      </div>

      <div className="card p-5 space-y-4">

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Client <span className="text-red-400">*</span></label>
          <select value={form.client_id} onChange={e => set('client_id', e.target.value)} className="input w-full">
            <option value="">Select client…</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.classification})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Product Description <span className="text-red-400">*</span></label>
          <input
            type="text"
            value={form.product_description}
            onChange={e => set('product_description', e.target.value)}
            placeholder="e.g. Printed Monocarton 100gsm 4 colour"
            className="input w-full"
          />
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Quantity <span className="text-red-400">*</span></label>
          <input
            type="number"
            min="1"
            value={form.quantity}
            onChange={e => set('quantity', e.target.value)}
            placeholder="e.g. 5000"
            className="input w-full"
          />
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Delivery Expectation <span className="text-red-400">*</span></label>
          <input
            type="date"
            value={form.delivery_expectation}
            onChange={e => set('delivery_expectation', e.target.value)}
            className="input w-full"
          />
        </div>

        <div>
          <label className="text-xs text-[--text-muted] mb-1 block">Special Instructions <span className="text-[--text-faint]">(optional)</span></label>
          <textarea
            value={form.special_instructions}
            onChange={e => set('special_instructions', e.target.value)}
            placeholder="Any client-specific notes from the order…"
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
            {submitting ? 'Creating SO…' : 'Create Sales Order'}
          </button>
          <Link href="/dashboard/sales-orders" className="btn-secondary px-4">
            Cancel
          </Link>
        </div>
      </div>
    </div>
  );
}