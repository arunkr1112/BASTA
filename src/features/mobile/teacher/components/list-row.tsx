import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { cn } from '@/lib/utils';

interface MenuRowProps {
  icon: LucideIcon;
  label: string;
  hint?: string;
  to?: string;
  onClick?: () => void;
  destructive?: boolean;
  trailing?: ReactNode;
  testId?: string;
}

/** Tappable settings-style row (≥44px) used by the "More" menu. */
export function MenuRow({ icon: Icon, label, hint, to, onClick, destructive, trailing, testId }: MenuRowProps) {
  const body = (
    <>
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-lg',
          destructive ? 'bg-red-soft text-destructive' : 'bg-paper-2 text-navy',
        )}
      >
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className={cn('block text-sm font-medium', destructive && 'text-destructive')}>{label}</span>
        {hint ? <span className="block truncate text-xs text-muted-foreground">{hint}</span> : null}
      </span>
      {trailing ?? <ChevronRight className="size-4 text-muted-foreground" aria-hidden />}
    </>
  );
  const className = 'flex min-h-14 w-full items-center gap-3 px-4 py-2 transition-colors hover:bg-muted';
  if (to) {
    return (
      <Link to={to} className={className} data-testid={testId}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={className} data-testid={testId}>
      {body}
    </button>
  );
}

/** Groups MenuRows inside a rounded card with dividers. */
export function MenuGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-card">
      {title ? <h2 className="px-4 pt-3 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h2> : null}
      <div className="divide-y divide-line">{children}</div>
    </section>
  );
}

/** Simple list row for data items (periods, notices, homework…). */
export function ItemRow({
  title,
  meta,
  leading,
  trailing,
  onClick,
  to,
  className,
}: {
  title: ReactNode;
  meta?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
  to?: string;
  className?: string;
}) {
  const inner = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{title}</span>
        {meta ? <span className="block text-xs text-muted-foreground">{meta}</span> : null}
      </span>
      {trailing}
    </>
  );
  const base = cn('flex min-h-12 w-full items-center gap-3 py-2 text-left', className);
  if (to) {
    return (
      <Link to={to} className={cn(base, 'hover:bg-muted')}>
        {inner}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn(base, 'hover:bg-muted')}>
        {inner}
      </button>
    );
  }
  return <div className={base}>{inner}</div>;
}
