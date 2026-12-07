import { lazy } from 'react';
import { Navigate, type RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Directory = lazy(() => import('@/features/students/pages/student-directory-page').then((m) => ({ default: m.StudentDirectoryPage })));
const Detail = lazy(() => import('@/features/students/pages/student-detail-page').then((m) => ({ default: m.StudentDetailPage })));
const Form = lazy(() => import('@/features/students/pages/student-form-page').then((m) => ({ default: m.StudentFormPage })));
const Dashboard = lazy(() => import('@/features/students/pages/student-dashboard-page').then((m) => ({ default: m.StudentDashboardPage })));
const Fees = lazy(() => import('@/features/students/pages/student-fees-page').then((m) => ({ default: m.StudentFeesPage })));
const Health = lazy(() => import('@/features/students/pages/student-health-page').then((m) => ({ default: m.StudentHealthPage })));
const Documents = lazy(() => import('@/features/students/pages/student-documents-page').then((m) => ({ default: m.StudentDocumentsPage })));
const Discipline = lazy(() => import('@/features/students/pages/student-discipline-page').then((m) => ({ default: m.StudentDisciplinePage })));
const Leave = lazy(() => import('@/features/students/pages/student-leave-page').then((m) => ({ default: m.StudentLeavePage })));
const Promotions = lazy(() => import('@/features/students/pages/student-promotions-page').then((m) => ({ default: m.StudentPromotionsPage })));

export const studentsRoutes: RouteObject[] = [
  { path: '/students/dashboard', element: <RequirePermission permission="students:view"><Dashboard /></RequirePermission> },
  { path: '/students', element: <RequirePermission permission="students:view"><Directory /></RequirePermission> },
  {
    // "Add student" was removed: a student only exists after admission. This keeps the old
    // link/bookmark working by sending it to the Admissions "Take admission" flow instead.
    path: '/students/new',
    element: (
      <RequirePermission permission="students:create">
        <Navigate to="/admissions/take" replace />
      </RequirePermission>
    ),
  },
  { path: '/students/fees', element: <RequirePermission permission="fees:view"><Fees /></RequirePermission> },
  { path: '/students/health', element: <RequirePermission permission="health:view"><Health /></RequirePermission> },
  { path: '/students/documents', element: <RequirePermission permission="students:view"><Documents /></RequirePermission> },
  { path: '/students/discipline', element: <RequirePermission permission="students:view"><Discipline /></RequirePermission> },
  { path: '/students/leave', element: <RequirePermission permission="students:view"><Leave /></RequirePermission> },
  { path: '/students/promotions', element: <RequirePermission permission="students:edit"><Promotions /></RequirePermission> },
  { path: '/students/:id', element: <RequirePermission permission="students:view"><Detail /></RequirePermission> },
  { path: '/students/:id/edit', element: <RequirePermission permission="students:edit"><Form /></RequirePermission> },
];
