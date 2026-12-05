import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Dashboard = lazy(() => import('@/features/communication/pages/communication-dashboard-page').then((m) => ({ default: m.CommunicationDashboardPage })));
const Notices = lazy(() => import('@/features/communication/pages/notices-page').then((m) => ({ default: m.NoticesPage })));
const Messages = lazy(() => import('@/features/communication/pages/messages-page').then((m) => ({ default: m.MessagesPage })));
const Ptm = lazy(() => import('@/features/communication/pages/ptm-page').then((m) => ({ default: m.PtmPage })));
const Surveys = lazy(() => import('@/features/communication/pages/surveys-page').then((m) => ({ default: m.SurveysPage })));
const Complaints = lazy(() => import('@/features/communication/pages/complaints-page').then((m) => ({ default: m.ComplaintsPage })));
const Parents = lazy(() => import('@/features/communication/pages/parent-accounts-page').then((m) => ({ default: m.ParentAccountsPage })));

/** Paths mirror the Parents & Communication group in src/app/navigation.ts. */
export const communicationRoutes: RouteObject[] = [
  { path: '/communication/dashboard', element: <RequirePermission permission="communication:view"><Dashboard /></RequirePermission> },
  { path: '/communication/notices', element: <RequirePermission permission="communication:view"><Notices /></RequirePermission> },
  { path: '/communication/messages', element: <RequirePermission permission="communication:send_sms"><Messages /></RequirePermission> },
  { path: '/communication/ptm', element: <RequirePermission permission="communication:view"><Ptm /></RequirePermission> },
  { path: '/communication/surveys', element: <RequirePermission permission="communication:surveys"><Surveys /></RequirePermission> },
  { path: '/communication/complaints', element: <RequirePermission permission="communication:view"><Complaints /></RequirePermission> },
  { path: '/communication/parents', element: <RequirePermission permission="communication:view"><Parents /></RequirePermission> },
];
