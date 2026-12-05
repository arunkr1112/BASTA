import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Overview = lazy(() => import('@/features/attendance/pages/attendance-overview-page').then((m) => ({ default: m.AttendanceOverviewPage })));
const Mark = lazy(() => import('@/features/attendance/pages/mark-attendance-page').then((m) => ({ default: m.MarkAttendancePage })));
const Absentees = lazy(() => import('@/features/attendance/pages/chronic-absentees-page').then((m) => ({ default: m.ChronicAbsenteesPage })));
const Rules = lazy(() => import('@/features/attendance/pages/attendance-rules-page').then((m) => ({ default: m.AttendanceRulesPage })));

export const attendanceRoutes: RouteObject[] = [
  { path: '/attendance', element: <RequirePermission permission="attendance:view"><Overview /></RequirePermission> },
  { path: '/attendance/mark', element: <RequirePermission permission="attendance:mark"><Mark /></RequirePermission> },
  { path: '/attendance/absentees', element: <RequirePermission permission="attendance:report"><Absentees /></RequirePermission> },
  { path: '/attendance/rules', element: <RequirePermission permission="attendance:edit"><Rules /></RequirePermission> },
];
