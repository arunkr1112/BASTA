import type { LucideIcon } from 'lucide-react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  trend?: { value: number; label?: string };
  tone?: 'default' | 'success' | 'warning' | 'danger';
  className?: string;
  onClick?: () => void;
  testId?: string;
}

const toneClass: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'text-foreground',
  success: 'text-teal-ink',
  warning: 'text-amber-ink',
  danger: 'text-destructive',
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  trend,
  tone = 'default',
  className,
  onClick,
  testId,
}: StatCardProps) {
  const interactive = Boolean(onClick);
  return (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      data-testid={testId}
      className={cn(
        'flex flex-col gap-2 rounded-2xl border border-line bg-card px-4 py-4 shadow-[0_1px_2px_rgba(18,22,58,0.04)]',
        interactive &&
          'cursor-pointer text-left transition-colors outline-none hover:bg-paper-2/60 focus-visible:ring-2 focus-visible:ring-ring/30',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </div>
        {Icon ? <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden /> : null}
      </div>
      <div className={cn('font-display text-2xl font-semibold tabular', toneClass[tone])}>
        {value}
      </div>
      {hint || trend ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {trend ? (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 font-medium',
                trend.value >= 0 ? 'text-teal-ink' : 'text-destructive',
              )}
            >
              {trend.value >= 0 ? (
                <ArrowUpRight className="size-3" />
              ) : (
                <ArrowDownRight className="size-3" />
              )}
              {Math.abs(trend.value)}%{trend.label ? ` ${trend.label}` : ''}
            </span>
          ) : null}
          {hint ? <span>{hint}</span> : null}
        </div>
      ) : null}
    </div>
  );
}

export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4', className)}>
      {children}
    </div>
  );
}
