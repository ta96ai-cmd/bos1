'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Package, ClipboardList, Users, Truck,
  ShoppingCart, FileText, BarChart2, Settings, Bell,
  LogOut, ChevronRight, Building2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import type { BosUser, UserRole } from '@/types';
import { getRoleLabel, cn } from '@/lib/utils';

// Nav items — role visibility defined per item
const NAV_ITEMS = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    roles: ['owner', 'production_manager', 'production_resource', 'accounts_resource', 'dispatch_resource'] as UserRole[],
  },
  {
    label: 'Job Cards',
    href: '/dashboard/job-cards',
    icon: ClipboardList,
    roles: ['owner', 'production_manager', 'production_resource'] as UserRole[],
  },
  {
    label: 'Orders',
    href: '/dashboard/orders',
    icon: Package,
    roles: ['owner', 'production_manager', 'production_resource', 'accounts_resource'] as UserRole[],
  },
  {
    label: 'Dispatch',
    href: '/dashboard/dispatch',
    icon: Truck,
    roles: ['owner', 'production_manager', 'dispatch_resource'] as UserRole[],
  },
  {
    label: 'Sales Orders',
    href: '/dashboard/sales-orders',
    icon: ShoppingCart,
    roles: ['owner', 'production_manager', 'production_resource', 'accounts_resource'] as UserRole[],
  },
  {
    label: 'Purchase Orders',
    href: '/dashboard/purchase-orders',
    icon: FileText,
    roles: ['owner', 'production_manager', 'accounts_resource'] as UserRole[],
  },
  {
    label: 'Clients',
    href: '/dashboard/clients',
    icon: Users,
    roles: ['owner', 'accounts_resource'] as UserRole[],
  },
  {
    label: 'Vendors',
    href: '/dashboard/vendors',
    icon: Building2,
    roles: ['owner', 'accounts_resource'] as UserRole[],
  },
  {
    label: 'Reports',
    href: '/dashboard/reports',
    icon: BarChart2,
    roles: ['owner', 'production_manager'] as UserRole[],
  },
  {
    label: 'Settings',
    href: '/dashboard/settings',
    icon: Settings,
    roles: ['owner'] as UserRole[],
  },
];

interface AppShellProps {
  user: BosUser;
  children: React.ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const visibleNav = NAV_ITEMS.filter(item => item.roles.includes(user.role));

  async function handleSignOut() {
  await supabase.auth.signOut();
  window.location.href = '/login';
}

  return (
    <div className="flex h-screen bg-[--bg-primary] overflow-hidden">
      {/* ── Sidebar ─────────────────────────────────────────────────── */}
      <aside className="w-56 flex-shrink-0 flex flex-col bg-[--bg-secondary] border-r border-[--border]">
        {/* Logo */}
        <div className="h-14 flex items-center px-4 border-b border-[--border]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-brand-600 rounded flex items-center justify-center">
              <span className="text-white font-bold text-xs">B</span>
            </div>
            <span className="font-semibold text-sm tracking-tight">BOS</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
          {visibleNav.map(item => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm transition-colors',
                  active
                    ? 'bg-brand-600/15 text-brand-400 font-medium'
                    : 'text-[--text-muted] hover:text-[--text-primary] hover:bg-[--bg-surface]'
                )}
              >
                <Icon size={16} className="flex-shrink-0" />
                {item.label}
                {active && <ChevronRight size={12} className="ml-auto opacity-50" />}
              </Link>
            );
          })}
        </nav>

        {/* User block */}
        <div className="border-t border-[--border] p-3">
          <div className="flex items-center gap-2 px-1 mb-2">
            <div className="w-7 h-7 rounded-full bg-brand-600/20 flex items-center justify-center text-brand-400 text-xs font-medium flex-shrink-0">
              {user.full_name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[--text-primary] truncate">{user.full_name}</p>
              <p className="text-xs text-[--text-faint] truncate">{getRoleLabel(user.role)}</p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 w-full px-2 py-1.5 rounded text-xs text-[--text-muted] hover:text-[--text-primary] hover:bg-[--bg-surface] transition-colors"
          >
            <LogOut size={13} />
            Sign out
          </button>
        </div>
      </aside>

      {/* ── Main content ────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-14 flex-shrink-0 flex items-center justify-between px-6 bg-[--bg-secondary] border-b border-[--border]">
          <div className="text-sm text-[--text-muted]">
            {/* Breadcrumb or page title injected by pages */}
          </div>
          <div className="flex items-center gap-3">
            {/* Alerts bell */}
            <Link
              href="/dashboard/alerts"
              className="relative flex items-center justify-center w-8 h-8 rounded-md text-[--text-muted] hover:text-[--text-primary] hover:bg-[--bg-surface] transition-colors"
            >
              <Bell size={16} />
              {/* Alert badge — will show count from real-time query */}
              {/* <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-white text-[9px] flex items-center justify-center">3</span> */}
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
