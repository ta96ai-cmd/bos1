import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, isPast, isToday, isTomorrow } from 'date-fns';
import type { ClientClass, JobCardStatus, UserRole } from '@/types';

// ─── Classname helper ─────────────────────────────────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Date helpers ─────────────────────────────────────────────────────────────
export function formatDate(date: string | Date | null): string {
  if (!date) return '—';
  return format(new Date(date), 'dd MMM yyyy');
}

export function formatDateTime(date: string | Date | null): string {
  if (!date) return '—';
  return format(new Date(date), 'dd MMM yyyy, h:mm a');
}

export function timeAgo(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function isDatePast(date: string | null): boolean {
  if (!date) return false;
  return isPast(new Date(date));
}

export function isDueToday(date: string | null): boolean {
  if (!date) return false;
  return isToday(new Date(date));
}

export function isDueTomorrow(date: string | null): boolean {
  if (!date) return false;
  return isTomorrow(new Date(date));
}

export function daysRemaining(deliveryDate: string | null): number | null {
  if (!deliveryDate) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(deliveryDate);
  due.setHours(0, 0, 0, 0);
  return Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

// ─── Client class helpers ─────────────────────────────────────────────────────
export function getClassColor(cls: ClientClass): string {
  switch (cls) {
    case 'A': return 'text-red-500';
    case 'B': return 'text-amber-500';
    case 'C': return 'text-gray-400';
  }
}

export function getClassBadgeStyle(cls: ClientClass): string {
  switch (cls) {
    case 'A': return 'bg-red-500/10 text-red-500 border border-red-500/20';
    case 'B': return 'bg-amber-500/10 text-amber-500 border border-amber-500/20';
    case 'C': return 'bg-gray-500/10 text-gray-400 border border-gray-500/20';
  }
}

// Sorting priority: A=1, B=2, C=3
// Note: DB column on job_cards is 'client_class_at_job' (not 'client_class_at_time')
export function getClassPriority(cls: ClientClass): number {
  switch (cls) {
    case 'A': return 1;
    case 'B': return 2;
    case 'C': return 3;
  }
}

// ─── Job status helpers ───────────────────────────────────────────────────────
export function getStatusColor(status: string): string {
  switch (status) {
    case 'created':            return 'text-slate-400';
    case 'material_confirmed': return 'text-blue-400';
    case 'released':           return 'text-violet-400';
    case 'in_progress':        return 'text-emerald-400';
    case 'qc':                 return 'text-amber-400';
    case 'packing':            return 'text-orange-400';
    case 'ready_for_dispatch': return 'text-green-400';
    case 'dispatched':         return 'text-green-300';
    case 'invoiced':           return 'text-gray-300';
    default:                   return 'text-slate-400';
  }
}

export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    'created':            'Created',
    'material_confirmed': 'Material Confirmed',
    'released':           'Released',
    'in_progress':        'In Progress',
    'qc':                 'QC',
    'packing':            'Packing',
    'ready_for_dispatch': 'Ready for Dispatch',
    'dispatched':         'Dispatched',
    'invoiced':           'Invoiced',
  };
  return labels[status] ?? status;
}

export function getStatusBadgeStyle(status: string): string {
  switch (status) {
    case 'created':
      return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
    case 'material_confirmed':
      return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
    case 'released':
      return 'bg-violet-500/10 text-violet-400 border border-violet-500/20';
    case 'in_progress':
      return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
    case 'qc':
      return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
    case 'packing':
      return 'bg-orange-500/10 text-orange-400 border border-orange-500/20';
    case 'ready_for_dispatch':
      return 'bg-green-500/10 text-green-400 border border-green-500/20';
    case 'dispatched':
      return 'bg-green-300/10 text-green-300 border border-green-300/20';
    case 'invoiced':
      return 'bg-gray-500/10 text-gray-300 border border-gray-300/20';
    default:
      return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
  }
}

// ─── Role helpers ─────────────────────────────────────────────────────────────
export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'owner':                return 'Owner / Brother';
    case 'production_manager':   return 'Production Manager';
    case 'production_resource':  return 'Production Resource';
    case 'accounts_resource':    return 'Accounts Resource';
    case 'dispatch_resource':    return 'Dispatch Resource';
  }
}

// ─── Permission checks ────────────────────────────────────────────────────────
export function canReleaseJob(role: UserRole): boolean {
  return role === 'owner' || role === 'production_manager';
}

export function canFlagDelayed(role: UserRole): boolean {
  return role === 'owner' || role === 'production_manager' || role === 'production_resource';
}

export function canReassignPriority(role: UserRole): boolean {
  return role === 'owner' || role === 'production_manager';
}

export function canMarkDispatched(role: UserRole): boolean {
  return role === 'owner' || role === 'production_manager' || role === 'dispatch_resource';
}

export function canChangeClientClassification(role: UserRole): boolean {
  return role === 'owner'; // Owner ONLY
}

export function canCreateEditSalesOrder(role: UserRole): boolean {
  return role === 'owner' || role === 'accounts_resource';
}

export function canCreateEditPurchaseOrder(role: UserRole): boolean {
  return role === 'owner' || role === 'accounts_resource';
}

export function canConfirmGRN(role: UserRole): boolean {
  return role === 'owner' || role === 'accounts_resource';
}

export function canGenerateDeliveryChallan(role: UserRole): boolean {
  return role === 'owner' || role === 'dispatch_resource';
}

export function canCreateEditClient(role: UserRole): boolean {
  return role === 'owner' || role === 'accounts_resource';
}

export function canCreateEditVendor(role: UserRole): boolean {
  return role === 'owner' || role === 'accounts_resource';
}

// ─── Auto-number generators ───────────────────────────────────────────────────
// These generate the format — actual sequence numbers come from the DB
// Format: RW-[ORDER_REF_SHORT]-[SEQ] e.g. RW-015-03
export function formatJobNumber(orderRef: string, sequence: number): string {
  const seq = String(sequence).padStart(2, '0');
  return `RW-${orderRef}-${seq}`;
}
