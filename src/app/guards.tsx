import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';

import { ErrorState } from '@/components/error-state';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useSession } from '@/store/session';
import type { Permission } from '@/types/access';
import { ROLE_META, type Shell } from '@/types/auth';

/** Redirects to /login when no demo session exists. */
export function RequireAuth() {
  const user = useSession((s) => s.user);
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Ensures the active role uses the given shell; otherwise sends it home. */
export function RequireShell({ shell }: { shell: Shell }) {
  const user = useSession((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  const meta = ROLE_META[user.activeRole];
  if (meta.shell !== shell) return <Navigate to={meta.home} replace />;
  return <Outlet />;
}

/** Ensures the route's role prefix matches the active mobile role. */
export function RequireRolePrefix({ role }: { role: keyof typeof ROLE_META }) {
  const user = useSession((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (user.activeRole !== role) return <Navigate to={ROLE_META[user.activeRole].home} replace />;
  return <Outlet />;
}

/**
 * Route-level permission check. This is a demo convenience only; the backend
 * must enforce authorization for real.
 */
export function RequirePermission({
  permission,
  children,
}: {
  permission: Permission | Permission[];
  children?: ReactNode;
}) {
  const perms = usePermissions();
  const list = Array.isArray(permission) ? permission : [permission];
  if (!perms.hasAny(list)) {
    return (
      <ErrorState
        title="You don't have access to this page"
        description={`Your current role (${perms.activeRole ?? 'none'}) is missing: ${list.join(', ')}. Ask an admin to update your role in Settings → Roles & Permissions.`}
      />
    );
  }
  return children ? <>{children}</> : <Outlet />;
}

/** Sends a signed-in user from / or /login to their role home. */
export function RedirectHome() {
  const user = useSession((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_META[user.activeRole].home} replace />;
}
