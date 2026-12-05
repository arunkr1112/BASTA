import { useMemo } from 'react';

import { DEFAULT_ROLE_PERMISSIONS } from '@/features/access/defaults';
import { useRoleDefinitions } from '@/features/access/hooks/use-role-definitions';
import { useSession } from '@/store/session';
import type { Permission } from '@/types/access';
import type { Role } from '@/types/auth';

export interface PermissionSet {
  has: (permission: Permission) => boolean;
  hasAny: (permissions: Permission[]) => boolean;
  all: ReadonlySet<Permission>;
  roles: Role[];
  activeRole: Role | null;
}

/**
 * Effective permissions for the signed-in user: union of all assigned roles.
 * Reads editable role definitions from the access repository, falling back to
 * compiled defaults while the query loads.
 */
export function usePermissions(): PermissionSet {
  const user = useSession((s) => s.user);
  const { data: definitions } = useRoleDefinitions();

  return useMemo(() => {
    const roles = user?.roles ?? [];
    const all = new Set<Permission>();
    for (const role of roles) {
      const def = definitions?.find((d) => d.id === role);
      const perms = def?.permissions ?? DEFAULT_ROLE_PERMISSIONS[role] ?? [];
      perms.forEach((p) => all.add(p));
    }
    return {
      all,
      roles,
      activeRole: user?.activeRole ?? null,
      has: (p) => all.has(p),
      hasAny: (ps) => ps.some((p) => all.has(p)),
    };
  }, [user, definitions]);
}
