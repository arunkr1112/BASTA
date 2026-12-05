import { expiryLabel, expiryTone, expiryToneClass } from '@/features/transport/utils';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Date + coloured "days left" chip for a vehicle document or service due date. */
export function ExpiryCell({ date, daysLeft, className }: { date: string; daysLeft: number; className?: string }) {
  const tone = expiryTone(daysLeft);
  return (
    <div className={cn('flex flex-col gap-0.5', className)}>
      <span className="text-sm">{formatDate(date)}</span>
      <span className={cn('inline-flex w-fit rounded-md px-1.5 py-0.5 text-[11px] font-medium', expiryToneClass[tone])}>{expiryLabel(daysLeft)}</span>
    </div>
  );
}

export function DaysLeftBadge({ daysLeft, className }: { daysLeft: number; className?: string }) {
  const tone = expiryTone(daysLeft);
  return <span className={cn('inline-flex rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap', expiryToneClass[tone], className)}>{expiryLabel(daysLeft)}</span>;
}
