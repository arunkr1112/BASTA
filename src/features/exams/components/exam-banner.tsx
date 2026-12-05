import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

const TONES = {
  warning: 'border-amber-ink/20 bg-amber-soft text-amber-ink',
  success: 'border-teal-ink/20 bg-teal-soft text-teal-ink',
  muted: 'border-line bg-paper-2 text-muted-foreground',
} as const;

interface ExamBannerProps {
  icon: LucideIcon;
  tone: keyof typeof TONES;
  children: ReactNode;
  testId?: string;
  className?: string;
}

/** Inline status strip used above marks sheets and result tables. */
export function ExamBanner({ icon: Icon, tone, children, testId, className }: ExamBannerProps) {
  return (
    <div role="status" data-testid={testId} className={cn('flex items-start gap-2 rounded-lg border px-3 py-2 text-sm', TONES[tone], className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </div>
  );
}
