import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const ManagementDashboard = lazy(() =>
  import('@/features/reports/pages/management-dashboard-page').then((m) => ({ default: m.ManagementDashboardPage })),
);
const ReportCenter = lazy(() =>
  import('@/features/reports/pages/report-center-page').then((m) => ({ default: m.ReportCenterPage })),
);
const ScheduledReports = lazy(() =>
  import('@/features/reports/pages/scheduled-reports-page').then((m) => ({ default: m.ScheduledReportsPage })),
);

export const reportsRoutes: RouteObject[] = [
  {
    path: '/reports/management',
    element: (
      <RequirePermission permission="reports:view_student">
        <ManagementDashboard />
      </RequirePermission>
    ),
  },
  {
    path: '/reports',
    element: (
      <RequirePermission permission="reports:view_student">
        <ReportCenter />
      </RequirePermission>
    ),
  },
  {
    path: '/reports/scheduled',
    element: (
      <RequirePermission permission="reports:view_student">
        <ScheduledReports />
      </RequirePermission>
    ),
  },
];
