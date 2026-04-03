import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export default async function VendorsPage() {
  const supabase = createClient();

  const { data } = await supabase
    .from('vendors')
    .select('*')
    .order('vendor_type', { ascending: true })
    .order('name', { ascending: true });

  const vendors = data ?? [];
  const regular = vendors.filter((v: any) => v.vendor_type?.toLowerCase() === 'regular');
  const spot = vendors.filter((v: any) => v.vendor_type?.toLowerCase() === 'spot');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Vendors</h1>
          <p className="text-xs text-[--text-muted] mt-0.5">
            {regular.length} regular · {spot.length} spot
          </p>
        </div>
        <Link href="/dashboard/vendors/new" className="btn-primary flex items-center gap-1.5">
          <Plus size={14} /> New Vendor
        </Link>
      </div>

      <div className="card overflow-hidden">
        {vendors.length === 0 ? (
          <div className="py-12 text-center text-sm text-[--text-faint]">No vendors yet</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[--border]">
                {['Name', 'Type', 'Contact', 'Materials Supplied', 'Lead Time', 'Status'].map(h => (
                  <th key={h} className="table-cell table-header text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {vendors.map((vendor: any) => (
                <tr key={vendor.id} className="table-row">
                  <td className="table-cell">
                    <Link
                      href={`/dashboard/vendors/${vendor.id}`}
                      className="text-sm text-brand-400 hover:underline"
                    >
                      {vendor.name}
                    </Link>
                  </td>
                  <td className="table-cell">
                    <span className={cn('badge',
                      vendor.vendor_type === 'Regular'
                        ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                        : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                    )}>
                      {vendor.vendor_type}
                    </span>
                  </td>
                  <td className="table-cell text-xs text-[--text-muted]">
                    {vendor.contact_phone ?? vendor.contact ?? '—'}
                  </td>
                  <td className="table-cell text-xs text-[--text-muted] max-w-[200px] truncate">
                    {vendor.material_types_supplied ?? '—'}
                  </td>
                  <td className="table-cell text-xs text-[--text-muted]">
                    {vendor.standard_lead_time_days ? `${vendor.standard_lead_time_days} days` : '—'}
                  </td>
                  <td className="table-cell">
                    <span className={cn('badge', vendor.active
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-gray-500/10 text-gray-400 border border-gray-500/20'
                    )}>
                      {vendor.active ? 'Active' : 'Inactive'}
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