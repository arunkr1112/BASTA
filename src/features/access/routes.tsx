import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Roles = lazy(() => import('@/features/access/pages/roles-permissions-page').then((m) => ({ default: m.RolesPermissionsPage })));
const Users = lazy(() => import('@/features/access/pages/users-access-page').then((m) => ({ default: m.UsersAccessPage })));

export const accessRoutes: RouteObject[] = [
  { path: '/settings/roles', element: <RequirePermission permission="settings:manage_roles"><Roles /></RequirePermission> },
  { path: '/settings/users', element: <RequirePermission permission="settings:manage_users"><Users /></RequirePermission> },
];
