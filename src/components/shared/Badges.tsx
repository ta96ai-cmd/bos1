import { cn, getClassBadgeStyle, getStatusBadgeStyle, getStatusLabel } from '@/lib/utils';import type { ClientClass, JobCardStatus } from '@/types';

export function ClassBadge({ cls }: { cls: ClientClass }) {
  return (
    <span className={cn('badge font-semibold', getClassBadgeStyle(cls))}>
      {cls}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn('badge', getStatusBadgeStyle(status))}>
      {getStatusLabel(status)}
    </span>
  );
}

export function AtRiskBadge() {
  return (
    <span className="badge bg-red-500/10 text-red-400 border border-red-500/20">
      ⚠ At Risk
    </span>
  );
}

export function OutsourcedBadge({ vendor }: { vendor?: string }) {
  return (
    <span className="badge bg-violet-500/10 text-violet-400 border border-violet-500/20">
      ↗ Out{vendor ? ` · ${vendor}` : ''}
    </span>
  );
}
