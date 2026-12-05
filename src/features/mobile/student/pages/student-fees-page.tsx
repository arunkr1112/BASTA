import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { DemoNotice } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { useLedger } from '@/features/fees/hooks';
import type { LedgerEntry } from '@/features/fees/types';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDateShort, formatINR } from '@/lib/format';

import { useStudentContext } from '../lib';

function outstanding(e: LedgerEntry): number {
  return Math.max(0, e.amount - e.concession + e.fine - e.paid);
}

function isDueLine(e: LedgerEntry): boolean {
  return e.status === 'Due' || e.status === 'Partial';
}

export function StudentFeesPage() {
  const ctx = useStudentContext();
  const ledger = useLedger(ctx.studentId);

  const loading = ctx.isLoading || ledger.isLoading;
  const errored = ctx.isError || ledger.isError;

  const dueLines = [...(ledger.data ?? [])].filter(isDueLine).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const paidLines = [...(ledger.data ?? [])].filter((e) => !isDueLine(e));
  const totalDue = dueLines.reduce((a, e) => a + outstanding(e), 0);

  return (
    <MobilePage title="Fees" back subtitle="Read-only — ask your parent to pay">
      {loading ? (
        <CardSkeleton />
      ) : errored ? (
        <ErrorState onRetry={() => void Promise.all([ctx.refetch(), ledger.refetch()])} />
      ) : !ctx.studentId ? (
        <EmptyState title="No student record linked" />
      ) : (
        <>
          <DemoNotice>Students can view fee status but payments are made from the parent app.</DemoNotice>
          <PhoneCard className={totalDue > 0 ? 'bg-amber-soft' : 'bg-teal-soft'}>
            <div className="text-xs text-muted-foreground">Total outstanding</div>
            <div className={totalDue > 0 ? 'font-display text-2xl font-semibold text-amber-ink' : 'font-display text-2xl font-semibold text-teal-ink'}>
              {formatINR(totalDue)}
            </div>
          </PhoneCard>

          <PhoneCard title="Due">
            {dueLines.length === 0 ? (
              <EmptyState compact title="No dues" description="All fees are paid up." />
            ) : (
              <ul className="divide-y divide-line">
                {dueLines.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium">{l.label}</div>
                      <div className="text-xs text-muted-foreground">Due {formatDateShort(l.dueDate)}</div>
                    </div>
                    <span className="font-semibold">{formatINR(outstanding(l))}</span>
                  </li>
                ))}
              </ul>
            )}
          </PhoneCard>

          {paidLines.length ? (
            <PhoneCard title="Paid">
              <ul className="divide-y divide-line">
                {paidLines.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span>{l.label}</span>
                    <StatusBadge status={l.status} />
                  </li>
                ))}
              </ul>
            </PhoneCard>
          ) : null}
        </>
      )}
    </MobilePage>
  );
}
