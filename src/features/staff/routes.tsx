import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Dashboard = lazy(() => import('@/features/staff/pages/staff-dashboard-page').then((m) => ({ default: m.StaffDashboardPage })));
const Directory = lazy(() => import('@/features/staff/pages/staff-directory-page').then((m) => ({ default: m.StaffDirectoryPage })));
const Detail = lazy(() => import('@/features/staff/pages/staff-detail-page').then((m) => ({ default: m.StaffDetailPage })));
const Form = lazy(() => import('@/features/staff/pages/staff-form-page').then((m) => ({ default: m.StaffFormPage })));
const Attendance = lazy(() => import('@/features/staff/pages/staff-attendance-page').then((m) => ({ default: m.StaffAttendancePage })));
const Substitutions = lazy(() => import('@/features/staff/pages/substitutions-page').then((m) => ({ default: m.SubstitutionsPage })));
const Workload = lazy(() => import('@/features/staff/pages/workload-page').then((m) => ({ default: m.WorkloadPage })));
const Payroll = lazy(() => import('@/features/staff/pages/payroll-page').then((m) => ({ default: m.PayrollPage })));
const Recruitment = lazy(() => import('@/features/staff/pages/recruitment-page').then((m) => ({ default: m.RecruitmentPage })));
const Appraisal = lazy(() => import('@/features/staff/pages/appraisal-page').then((m) => ({ default: m.AppraisalPage })));

export const staffRoutes: RouteObject[] = [
  { path: '/staff/dashboard', element: <RequirePermission permission="staff:view"><Dashboard /></RequirePermission> },
  { path: '/staff', element: <RequirePermission permission="staff:view"><Directory /></RequirePermission> },
  { path: '/staff/new', element: <RequirePermission permission="staff:create"><Form /></RequirePermission> },
  { path: '/staff/attendance', element: <RequirePermission permission="staff:view"><Attendance /></RequirePermission> },
  { path: '/staff/substitutions', element: <RequirePermission permission="staff:view"><Substitutions /></RequirePermission> },
  { path: '/staff/workload', element: <RequirePermission permission="staff:view"><Workload /></RequirePermission> },
  { path: '/staff/payroll', element: <RequirePermission permission="staff:payroll"><Payroll /></RequirePermission> },
  { path: '/staff/recruitment', element: <RequirePermission permission="staff:create"><Recruitment /></RequirePermission> },
  { path: '/staff/appraisal', element: <RequirePermission permission="staff:edit"><Appraisal /></RequirePermission> },
  { path: '/staff/:id', element: <RequirePermission permission="staff:view"><Detail /></RequirePermission> },
  { path: '/staff/:id/edit', element: <RequirePermission permission="staff:edit"><Form /></RequirePermission> },
];
