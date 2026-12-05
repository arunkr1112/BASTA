import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface MobilePageProps {
  title: string;
  subtitle?: string;
  back?: boolean | string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Page header + body for phone-style screens. */
export function MobilePage({ title, subtitle, back, actions, children, className }: MobilePageProps) {
  const navigate = useNavigate();
  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <header className="flex items-start gap-2">
        {back ? (
          <Button
            variant="ghost"
            size="icon-sm"
            className="-ml-2"
            aria-label="Back"
            onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}
          >
            <ArrowLeft />
          </Button>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl font-semibold">{title}</h1>
          {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
        </div>
        {actions}
      </header>
      {children}
    </div>
  );
}

export function PhoneCard({
  children,
  className,
  title,
  action,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  action?: ReactNode;
}) {
  return (
    <section className={cn('rounded-2xl border border-line bg-card p-4', className)}>
      {title || action ? (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title ? <h2 className="text-sm font-semibold">{title}</h2> : null}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}
