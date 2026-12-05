import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Config = lazy(() => import('@/features/school/pages/school-config-page').then((m) => ({ default: m.SchoolConfigPage })));

export const schoolRoutes: RouteObject[] = [
  { path: '/settings/school', element: <RequirePermission permission="settings:view"><Config /></RequirePermission> },
];
