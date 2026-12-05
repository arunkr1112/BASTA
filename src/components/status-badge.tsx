import { Badge, type badgeVariants } from '@/components/ui/badge';
import type { VariantProps } from 'class-variance-authority';

type Variant = NonNullable<VariantProps<typeof badgeVariants>['variant']>;

const MAP: Record<string, Variant> = {
  // generic
  active: 'success',
  inactive: 'secondary',
  done: 'success',
  complete: 'success',
  completed: 'success',
  pending: 'warning',
  'in progress': 'info',
  in_progress: 'info',
  open: 'warning',
  closed: 'secondary',
  resolved: 'success',
  draft: 'secondary',
  published: 'success',
  scheduled: 'info',
  cancelled: 'secondary',
  // attendance
  present: 'success',
  absent: 'destructive',
  late: 'warning',
  leave: 'info',
  // money
  paid: 'success',
  due: 'destructive',
  overdue: 'destructive',
  partial: 'warning',
  refunded: 'info',
  // approvals
  approved: 'success',
  rejected: 'destructive',
  // misc
  valid: 'success',
  expiring: 'warning',
  expired: 'destructive',
  ok: 'success',
  low: 'warning',
  high: 'destructive',
  medium: 'warning',
  issued: 'info',
  returned: 'success',
  lost: 'destructive',
  enquiry: 'info',
  admitted: 'success',
  waitlist: 'warning',
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const key = status.trim().toLowerCase();
  const variant = MAP[key] ?? 'secondary';
  return (
    <Badge variant={variant} className={className}>
      {status}
    </Badge>
  );
}
