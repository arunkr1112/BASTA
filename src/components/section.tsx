import type { ReactNode } from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface SectionProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  id?: string;
}

/** A titled content block. Used for grouping tables and forms on a page. */
export function Section({
  title,
  description,
  actions,
  children,
  className,
  contentClassName,
  id,
}: SectionProps) {
  return (
    <Card id={id} className={cn('gap-4', className)}>
      {title || actions ? (
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? <CardTitle>{title}</CardTitle> : null}
            {description ? <CardDescription>{description}</CardDescription> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </CardHeader>
      ) : null}
      <CardContent className={contentClassName}>{children}</CardContent>
    </Card>
  );
}

export function KeyValueList({
  items,
  className,
}: {
  items: { label: string; value: ReactNode }[];
  className?: string;
}) {
  return (
    <dl className={cn('divide-y divide-line', className)}>
      {items.map((it) => (
        <div key={it.label} className="flex items-center justify-between gap-4 py-2 text-sm">
          <dt className="text-muted-foreground">{it.label}</dt>
          <dd className="text-right font-medium">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DemoNotice({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'rounded-lg border border-amber-ink/20 bg-amber-soft px-3 py-2 text-xs text-amber-ink',
        className,
      )}
    >
      <span className="font-semibold">Demo mode: </span>
      {children}
    </div>
  );
}
