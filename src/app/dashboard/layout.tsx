'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { AppShell } from '@/components/shared/AppShell';
import type { BosUser } from '@/types';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const router = useRouter();
  const [user, setUser] = useState<BosUser | null>(null);

  useEffect(() => {
    async function load() {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) {
        router.push('/login');
        return;
      }
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', authUser.id)
        .single();
      if (!profile) {
        router.push('/login');
        return;
      }
      setUser({ id: authUser.id, email: authUser.email!, ...profile });
    }
    load();
  }, []);

  if (!user) return (
    <div className="min-h-screen bg-[--bg-primary] flex items-center justify-center">
      <p className="text-sm text-[--text-muted]">Loading…</p>
    </div>
  );

  return <AppShell user={user}>{children}</AppShell>;
}