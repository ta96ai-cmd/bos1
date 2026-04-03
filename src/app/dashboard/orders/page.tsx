import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { ClassBadge, StatusBadge } from '@/components/shared/Badges';
import { formatDate } from '@/lib/utils';

export default async function OrdersPage() {
  const supabase = createClient();

  const { data } = await supabase
    .from('orders')
    .select(`
      order_id, created_at, delivery_expectation, brother_confirmed,
      client:clients(name, classification),
      sales_order:sales_orders(so_number),
      job_cards(job_card_id, job_number, status, client_class_at_job)
    `)
    .order('created_at', { ascending: false });

  const orders = data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Orders</h1>
          <p className="text-xs text-[--text-muted] mt-0.5">
            {orders.length} total orders
          </p>
        </div>
      </div>

      <div className="card overflow-hidden">
        {orders.length === 0 ? (
          <div className="py-12 text-center text-sm text-[--text-faint]">No orders yet</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[--border]">
                {['Order ID', 'Client', 'Class', 'SO Number', 'Delivery Expectation', 'Job Cards', 'Confirmed', 'Received'].map(h => (
                  <th key={h} className="table-cell table-header text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((order: any) => (
                <tr key={order.order_id} className="table-row">
                  <td className="table-cell font-mono text-xs text-brand-400">
                    <Link href={`/dashboard/orders/${order.order_id}`} className="hover:underline">
                      {order.order_id.slice(0, 8)}…
                    </Link>
                  </td>
                  <td className="table-cell text-sm">{order.client?.name ?? '—'}</td>
                  <td className="table-cell">
                    <ClassBadge cls={order.client?.classification} />
                  </td>
                  <td className="table-cell text-xs font-mono text-[--text-muted]">
                    {order.sales_order?.so_number ?? '—'}
                  </td>
                  <td className="table-cell text-xs text-[--text-muted]">
                    {formatDate(order.delivery_expectation)}
                  </td>
                  <td className="table-cell">
                    <div className="flex flex-wrap gap-1">
                      {(order.job_cards ?? []).map((jc: any) => (
                        <Link
                          key={jc.job_card_id}
                          href={`/dashboard/job-cards/${jc.job_card_id}`}
                          className="font-mono text-xs text-brand-400 hover:underline"
                        >
                          {jc.job_number}
                        </Link>
                      ))}
                      {(order.job_cards ?? []).length === 0 && (
                        <span className="text-xs text-[--text-faint]">—</span>
                      )}
                    </div>
                  </td>
                  <td className="table-cell">
                    <span className={order.brother_confirmed
                      ? 'text-xs text-emerald-400'
                      : 'text-xs text-amber-400'
                    }>
                      {order.brother_confirmed ? '✓ Yes' : 'Pending'}
                    </span>
                  </td>
                  <td className="table-cell text-xs text-[--text-faint]">
                    {formatDate(order.created_at)}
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