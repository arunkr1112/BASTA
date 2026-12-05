import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Dashboard = lazy(() => import('@/features/hostel/pages/hostel-dashboard-page').then((m) => ({ default: m.HostelDashboardPage })));
const Rooms = lazy(() => import('@/features/hostel/pages/hostel-rooms-page').then((m) => ({ default: m.HostelRoomsPage })));
const Mess = lazy(() => import('@/features/hostel/pages/hostel-mess-page').then((m) => ({ default: m.HostelMessPage })));
const Passes = lazy(() => import('@/features/hostel/pages/hostel-passes-page').then((m) => ({ default: m.HostelPassesPage })));
const Fees = lazy(() => import('@/features/hostel/pages/hostel-fees-page').then((m) => ({ default: m.HostelFeesPage })));

export const hostelRoutes: RouteObject[] = [
  { path: '/hostel/dashboard', element: <RequirePermission permission="hostel:view"><Dashboard /></RequirePermission> },
  { path: '/hostel/rooms', element: <RequirePermission permission="hostel:view"><Rooms /></RequirePermission> },
  { path: '/hostel/mess', element: <RequirePermission permission="hostel:view"><Mess /></RequirePermission> },
  { path: '/hostel/passes', element: <RequirePermission permission="hostel:view"><Passes /></RequirePermission> },
  { path: '/hostel/fees', element: <RequirePermission permission="hostel:view"><Fees /></RequirePermission> },
];
