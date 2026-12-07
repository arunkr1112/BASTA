import { Badge, type badgeVariants } from '@/components/ui/badge';
import type { Approval } from '@/features/approvals/types';
import type { VariantProps } from 'class-variance-authority';

type Variant = NonNullable<VariantProps<typeof badgeVariants>['variant']>;

const STATUS_VARIANT: Record<Approval['status'], Variant> = {
  Pending: 'warning',
  Hold: 'info',
  Approved: 'success',
  Rejected: 'destructive',
};

/** Status chip for a ticket. Local to approvals so `Hold` gets its own colour
 * without touching the shared `StatusBadge` status→colour map. */
export function TicketStatusBadge({ status, className }: { status: Approval['status']; className?: string }) {
  return (
    <Badge variant={STATUS_VARIANT[status]} className={className}>
      {status}
    </Badge>
  );
}
