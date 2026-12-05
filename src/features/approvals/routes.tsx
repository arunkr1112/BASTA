import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Approvals = lazy(() => import('@/features/approvals/pages/approvals-page').then((m) => ({ default: m.ApprovalsPage })));

export const approvalsRoutes: RouteObject[] = [
  { path: '/approvals', element: <RequirePermission permission="approvals:view"><Approvals /></RequirePermission> },
];
