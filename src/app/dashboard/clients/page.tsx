import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { ClassBadge } from '@/components/shared/Badges';
import { cn } from '@/lib/utils';

export default async function ClientsPage() {
  const supabase = createClient();
  const { data: clients = [] } = await supabase
    .from('clients')
    .select('*')
    .order('classification', { ascending: true })
    .order('name', { ascending: true });

  const byClass = { A: 0, B: 0, C: 0 };
  for (const c of (clients ?? [])) {
    byClass[c.classification as 'A' | 'B' | 'C']++;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Clients</h1>
          <p className="text-xs text-[--text-muted] mt-0.5">
            {clients.length} total · {byClass.A} A-class · {byClass.B} B-class · {byClass.C} C-class
          </p>
        </div>
        <Link href="/dashboard/clients/new" className="btn-primary flex items-center gap-1.5">
          <Plus size={14} /> New Client
        </Link>
      </div>

      <div className="card overflow-hidden">
        {clients.length === 0 ? (
          <div className="py-12 text-center text-sm text-[--text-faint]">No clients yet</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[--border]">
                {['Code', 'Name', 'Class', 'GST', 'Payment Terms', 'Contact', 'Status'].map(h => (
                  <th key={h} className="table-cell table-header text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {clients.map((client: any) => (
                <tr key={client.id} className="table-row">
                  {/* client_code may be null until ALTER TABLE is run */}
                  <td className="table-cell font-mono text-xs text-[--text-muted]">
                    {client.client_code ?? '—'}
                  </td>
                  <td className="table-cell">
                    <Link href={`/dashboard/clients/${client.id}`} className="text-sm text-brand-400 hover:underline">

                      {client.name}
                    </Link>
                  </td>
                  <td className="table-cell"><ClassBadge cls={client.classification} /></td>
                  <td className="table-cell text-xs text-[--text-muted]">{client.gst_number ?? '—'}</td>
                  <td className="table-cell text-xs text-[--text-muted]">{client.payment_terms ?? '—'}</td>
                  <td className="table-cell text-xs text-[--text-muted]">{client.contact_phone ?? '—'}</td>
                  <td className="table-cell">
                    {/* DB column is 'active' not 'is_active' */}
                    <span className={cn('badge', client.active
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-gray-500/10 text-gray-400 border border-gray-500/20'
                    )}>
                      {client.active ? 'Active' : 'Inactive'}
                    </span>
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
