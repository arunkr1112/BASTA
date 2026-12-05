import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Dashboard = lazy(() => import('@/features/health/pages/health-dashboard-page').then((m) => ({ default: m.HealthDashboardPage })));
const Visits = lazy(() => import('@/features/health/pages/health-visits-page').then((m) => ({ default: m.HealthVisitsPage })));
const Visitors = lazy(() => import('@/features/health/pages/health-visitors-page').then((m) => ({ default: m.HealthVisitorsPage })));
const Incidents = lazy(() => import('@/features/health/pages/health-incidents-page').then((m) => ({ default: m.HealthIncidentsPage })));
const Emergency = lazy(() => import('@/features/health/pages/health-emergency-page').then((m) => ({ default: m.HealthEmergencyPage })));

export const healthRoutes: RouteObject[] = [
  { path: '/health/dashboard', element: <RequirePermission permission="health:view"><Dashboard /></RequirePermission> },
  { path: '/health/visits', element: <RequirePermission permission="health:view"><Visits /></RequirePermission> },
  { path: '/health/visitors', element: <RequirePermission permission="health:visitors"><Visitors /></RequirePermission> },
  { path: '/health/incidents', element: <RequirePermission permission="health:view"><Incidents /></RequirePermission> },
  { path: '/health/emergency', element: <RequirePermission permission="health:view"><Emergency /></RequirePermission> },
];
