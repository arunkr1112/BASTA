import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Directory = lazy(() => import('@/features/students/pages/student-directory-page').then((m) => ({ default: m.StudentDirectoryPage })));
const Detail = lazy(() => import('@/features/students/pages/student-detail-page').then((m) => ({ default: m.StudentDetailPage })));
const Form = lazy(() => import('@/features/students/pages/student-form-page').then((m) => ({ default: m.StudentFormPage })));

export const studentsRoutes: RouteObject[] = [
  { path: '/students', element: <RequirePermission permission="students:view"><Directory /></RequirePermission> },
  { path: '/students/new', element: <RequirePermission permission="students:create"><Form /></RequirePermission> },
  { path: '/students/:id', element: <RequirePermission permission="students:view"><Detail /></RequirePermission> },
  { path: '/students/:id/edit', element: <RequirePermission permission="students:edit"><Form /></RequirePermission> },
];
