import { ClipboardCheck, LayoutGrid, Settings2, UserX } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import type { Permission } from '@/types/access';

export type AttendancePageKey = 'overview' | 'mark' | 'absentees' | 'rules';

const LINKS: { key: AttendancePageKey; label: string; to: string; permission: Permission; icon: typeof LayoutGrid }[] = [
  { key: 'overview', label: 'Overview', to: '/attendance', permission: 'attendance:view', icon: LayoutGrid },
  { key: 'mark', label: 'Mark attendance', to: '/attendance/mark', permission: 'attendance:mark', icon: ClipboardCheck },
  { key: 'absentees', label: 'Chronic absentees', to: '/attendance/absentees', permission: 'attendance:report', icon: UserX },
  { key: 'rules', label: 'Rules', to: '/attendance/rules', permission: 'attendance:edit', icon: Settings2 },
];

/** Cross-links between the attendance pages, rendered inside `PageHeader` actions. */
export function AttendanceNavActions({ current }: { current: AttendancePageKey }) {
  const perms = usePermissions();
  return (
    <>
      {LINKS.filter((l) => l.key !== current && perms.has(l.permission)).map((l) => (
        <Button key={l.key} asChild variant="outline" size="sm">
          <Link to={l.to} data-testid={`attendance-nav-${l.key}`}>
            <l.icon /> {l.label}
          </Link>
        </Button>
      ))}
    </>
  );
}
