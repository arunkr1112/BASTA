import { Construction } from 'lucide-react';
import { useLocation } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { DESKTOP_NAV } from '@/app/navigation';

/**
 * Temporary stand-in used while a feature is being built out in a later phase.
 * Looks up the nav label for the current path so the page still reads sensibly.
 */
export function ModulePlaceholderPage({ phase }: { phase: number }) {
  const { pathname } = useLocation();
  let label = 'Module';
  let group = '';
  for (const g of DESKTOP_NAV) {
    const it = g.items.find((i) => i.to === pathname);
    if (it) {
      label = it.label;
      group = g.label;
      break;
    }
  }
  return (
    <>
      <PageHeader eyebrow={group} title={label} />
      <EmptyState
        icon={Construction}
        title={`${label} is scheduled for Phase ${phase}`}
        description="This module is on the implementation plan and will be built on the shared data layer and components."
      />
    </>
  );
}
