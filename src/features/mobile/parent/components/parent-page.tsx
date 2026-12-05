import { UserRoundX } from 'lucide-react';
import type { ReactNode } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { MobilePage } from '@/layouts/mobile-page';
import { ChildSwitcher } from '@/features/mobile/parent/components/child-switcher';
import { useParentChild, type ParentChildContext } from '@/features/mobile/parent/use-parent-child';

interface ParentPageProps {
  title: string;
  subtitle?: string;
  back?: boolean | string;
  actions?: ReactNode;
  /** Hide the child chips (e.g. on guardian-centric screens such as Profile). */
  hideSwitcher?: boolean;
  children: (ctx: ParentChildContext & { child: NonNullable<ParentChildContext['child']> }) => ReactNode;
}

/**
 * Standard parent screen: header, child switcher and resolved child record.
 * Handles loading / error / "no child linked" states so pages only render data.
 */
export function ParentPage({ title, subtitle, back, actions, hideSwitcher, children }: ParentPageProps) {
  const ctx = useParentChild();

  let body: ReactNode;
  if (ctx.isLoading) body = <PageSkeleton />;
  else if (ctx.isError) body = <ErrorState onRetry={ctx.refetch} />;
  else if (!ctx.child) {
    body = (
      <EmptyState
        icon={UserRoundX}
        title="No child linked to this account"
        description="Ask the school office to link your ward to your parent login."
      />
    );
  } else {
    body = children({ ...ctx, child: ctx.child });
  }

  return (
    <MobilePage title={title} subtitle={subtitle} back={back} actions={actions}>
      {hideSwitcher ? null : <ChildSwitcher ctx={ctx} />}
      {body}
    </MobilePage>
  );
}
