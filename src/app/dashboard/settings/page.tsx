'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const supabase = createClient();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      if (user) {
        const { data } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', user.id)
          .single();
        setProfile(data);
      }
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-[--text-muted]">Loading…</p>
    </div>
  );

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Settings</h1>
        <p className="text-xs text-[--text-muted] mt-0.5">System configuration and user management</p>
      </div>

      {/* Current User */}
      <div className="card p-5 space-y-4">
        <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider">Current User</h3>
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div>
            <p className="text-xs text-[--text-muted] mb-0.5">Name</p>
            <p>{profile?.full_name ?? user?.email ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs text-[--text-muted] mb-0.5">Role</p>
            <p className="capitalize">{profile?.role ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs text-[--text-muted] mb-0.5">Email</p>
            <p>{user?.email ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs text-[--text-muted] mb-0.5">User ID</p>
            <p className="font-mono text-xs text-[--text-faint]">{user?.id?.slice(0, 16)}…</p>
          </div>
        </div>
      </div>

      {/* System Info */}
      <div className="card p-5 space-y-4">
        <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider">System</h3>
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between py-2 border-b border-[--border]">
            <div>
              <p className="font-medium">Platform</p>
              <p className="text-xs text-[--text-muted]">Supabase + Vercel + Next.js 14</p>
            </div>
            <span className="badge bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Live</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-[--border]">
            <div>
              <p className="font-medium">Row Level Security</p>
              <p className="text-xs text-[--text-muted]">Deferred to Phase 3 — currently disabled</p>
            </div>
            <span className="badge bg-amber-500/10 text-amber-400 border border-amber-500/20">Phase 3</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-[--border]">
            <div>
              <p className="font-medium">Push Notifications</p>
              <p className="text-xs text-[--text-muted]">In-system alerts only — no email or SMS</p>
            </div>
            <span className="badge bg-[--bg-elevated] text-[--text-muted] border border-[--border]">In-system</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="font-medium">Inventory Tracking</p>
              <p className="text-xs text-[--text-muted]">Deferred to Phase 2</p>
            </div>
            <span className="badge bg-amber-500/10 text-amber-400 border border-amber-500/20">Phase 2</span>
          </div>
        </div>
      </div>

      {/* Build Phase Status */}
      <div className="card p-5 space-y-4">
        <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider">Build Phase Status</h3>
        <div className="space-y-2">
          {[
            { phase: 'Phase 1 — Documentation', status: 'complete', note: 'All modules M1–M5 documented' },
            { phase: 'Phase 2 — Master Data Library', status: 'complete', note: 'All 12 MDL tables built and populated' },
            { phase: 'Phase 3 — Job Card System', status: 'active', note: 'Core system live, frontend in progress' },
            { phase: 'Phase 4 — Dashboard', status: 'active', note: 'Live with real data' },
            { phase: 'Phase 5 — Onboarding & Go-Live', status: 'pending', note: 'Team training pending' },
          ].map(p => (
            <div key={p.phase} className="flex items-center justify-between py-2 border-b border-[--border] last:border-0">
              <div>
                <p className="text-sm font-medium">{p.phase}</p>
                <p className="text-xs text-[--text-muted]">{p.note}</p>
              </div>
              <span className={cn('badge',
                p.status === 'complete' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                p.status === 'active'   ? 'bg-brand-500/10 text-brand-400 border border-brand-500/20' :
                'bg-[--bg-elevated] text-[--text-muted] border border-[--border]'
              )}>
                {p.status === 'complete' ? '✓ Complete' : p.status === 'active' ? 'In Progress' : 'Pending'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}