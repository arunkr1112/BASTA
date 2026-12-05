import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

/** Simple list row for data items (stops, students, incidents…). */
export function ItemRow({
  title,
  meta,
  leading,
  trailing,
  onClick,
  className,
}: {
  title: ReactNode;
  meta?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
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
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn(base, 'hover:bg-muted')}>
        {inner}
      </button>
    );
  }
  return <div className={base}>{inner}</div>;
}
