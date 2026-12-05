import { lazy } from 'react';
import type { RouteObject } from 'react-router';

const Dashboard = lazy(() => import('@/features/dashboard/pages/dashboard-page').then((m) => ({ default: m.DashboardPage })));

/** The operations dashboard is the home for every desktop role, so it carries no permission gate. */
export const dashboardRoutes: RouteObject[] = [{ path: '/dashboard', element: <Dashboard /> }];
