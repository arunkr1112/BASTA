import { RESOURCE_LABELS, actionLabel, type Permission } from '@/types/access';

/** "Attendance → Mark" style label for a permission string. */
export function describePermission(p: Permission) {
  const [res, act] = p.split(':') as [keyof typeof RESOURCE_LABELS, string];
  return `${RESOURCE_LABELS[res] ?? res} → ${actionLabel(act)}`;
}
