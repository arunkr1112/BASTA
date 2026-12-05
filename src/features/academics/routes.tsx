import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Structure = lazy(() => import('@/features/academics/pages/structure-page').then((m) => ({ default: m.StructurePage })));

/** Only the structure page lives here; timetable, calendar, homework etc. register their own routes. */
export const academicsStructureRoutes: RouteObject[] = [
  { path: '/academics/structure', element: <RequirePermission permission="academics:view"><Structure /></RequirePermission> },
];
