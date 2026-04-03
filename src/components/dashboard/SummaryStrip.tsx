import Link from 'next/link';
import { AlertTriangle, Clock, Calendar, CalendarClock, Inbox, ExternalLink, Flag, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DashboardSummary } from '@/types';

interface MetricCardProps {
  label: string;
  value: number;
  icon: React.ElementType;
  variant?: 'default' | 'warning' | 'danger' | 'amber' | 'muted';
  href?: string;
}

function MetricCard({ label, value, icon: Icon, variant = 'default', href }: MetricCardProps) {
  const colorMap = {
    default: 'text-[--text-primary]',
    warning: 'text-amber-400',
    danger:  'text-red-400',
    amber:   'text-amber-400',
    muted:   'text-[--text-muted]',
  };

  const bgMap = {
    default: 'bg-[--bg-surface]',
    warning: 'bg-amber-500/5 border-amber-500/20',
    danger:  'bg-red-500/5 border-red-500/20',
    amber:   'bg-amber-500/5 border-amber-500/20',
    muted:   'bg-[--bg-surface]',
  };

  const content = (
    <div className={cn('card p-4 flex flex-col gap-2', bgMap[variant])}>
      <div className="flex items-center justify-between">
        <span className="text-xs text-[--text-muted]">{label}</span>
        <Icon size={14} className={colorMap[variant]} />
      </div>
      <span className={cn('text-2xl font-semibold tabular-nums', colorMap[variant])}>
        {value}
      </span>
    </div>
  );

  if (href) {
    return <Link href={href} className="block hover:opacity-90 transition-opacity">{content}</Link>;
  }
  return content;
}

interface SummaryStripProps {
  summary: DashboardSummary;
}

export function SummaryStrip({ summary }: SummaryStripProps) {
  return (
    <div className="grid grid-cols-4 lg:grid-cols-8 gap-3">
      <MetricCard
        label="Active Jobs"
        value={summary.total_active_jobs}
        icon={ExternalLink}
        href="/job-cards"
      />
      <MetricCard
        label="At Risk"
        value={summary.jobs_at_risk}
        icon={AlertTriangle}
        variant={summary.jobs_at_risk > 0 ? 'danger' : 'default'}
        href="/job-cards?filter=at-risk"
      />
      <MetricCard
        label="Due Today"
        value={summary.due_today}
        icon={Clock}
        variant={summary.due_today > 0 ? 'warning' : 'default'}
      />
      <MetricCard
        label="Due Tomorrow"
        value={summary.due_tomorrow}
        icon={Calendar}
      />
      <MetricCard
        label="Pending Release"
        value={summary.pending_release}
        icon={Inbox}
        variant={summary.pending_release > 0 ? 'warning' : 'default'}
        href="/job-cards?filter=pending-release"
      />
      <MetricCard
        label="Out for Process"
        value={summary.out_for_outsourcing}
        icon={CalendarClock}
        variant="muted"
      />
      {/* Internal ticketing metrics */}
      <MetricCard
        label="Open Flags"
        value={summary.open_flags}
        icon={Flag}
        variant={summary.open_flags > 0 ? 'amber' : 'default'}
        href="/alerts?type=flag"
      />
      <MetricCard
        label="Escalations"
        value={summary.open_escalations}
        icon={Zap}
        variant={summary.open_escalations > 0 ? 'danger' : 'default'}
        href="/alerts?type=escalation"
      />
    </div>
  );
}
