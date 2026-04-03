import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { ClassBadge } from '@/components/shared/Badges';
import { formatDate } from '@/lib/utils';
import { Plus } from 'lucide-react';

export default async function SalesOrdersPage() {
  const supabase = createClient();

  const { data } = await supabase
    .from('sales_orders')
    .select(`
      so_id, so_number, created_at, delivery_expectation, quantity,
      product_description, special_instructions,
      client:clients(name, classification)
    `)
    .order('created_at', { ascending: false });

  const salesOrders = data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Sales Orders</h1>
          <p className="text-xs text-[--text-muted] mt-0.5">
            {salesOrders.length} total
          </p>
        </div>
        <Link href="/dashboard/sales-orders/new" className="btn-primary flex items-center gap-1.5">
          <Plus size={14} /> New SO
        </Link>
      </div>

      <div className="card overflow-hidden">
        {salesOrders.length === 0 ? (
          <div className="py-12 text-center text-sm text-[--text-faint]">No sales orders yet</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[--border]">
                {['SO Number', 'Client', 'Class', 'Product', 'Qty', 'Delivery Expectation', 'Created'].map(h => (
                  <th key={h} className="table-cell table-header text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {salesOrders.map((so: any) => (
                <tr key={so.so_id} className="table-row">
                  <td className="table-cell font-mono text-xs text-brand-400">
                    {so.so_number}
                  </td>
                  <td className="table-cell text-sm">{so.client?.name ?? '—'}</td>
                  <td className="table-cell">
                    <ClassBadge cls={so.client?.classification} />
                  </td>
                  <td className="table-cell text-sm text-[--text-muted] max-w-[200px] truncate">
                    {so.product_description ?? '—'}
                  </td>
                  <td className="table-cell text-sm font-mono">
                    {so.quantity?.toLocaleString() ?? '—'}
                  </td>
                  <td className="table-cell text-xs text-[--text-muted]">
                    {formatDate(so.delivery_expectation)}
                  </td>
                  <td className="table-cell text-xs text-[--text-faint]">
                    {formatDate(so.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}