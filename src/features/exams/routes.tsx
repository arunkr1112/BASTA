import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const ExamsPage = lazy(() => import('@/features/exams/pages/exams-page').then((m) => ({ default: m.ExamsPage })));
const MarksEntryPage = lazy(() => import('@/features/exams/pages/marks-entry-page').then((m) => ({ default: m.MarksEntryPage })));
const ExamResultsPage = lazy(() => import('@/features/exams/pages/exam-results-page').then((m) => ({ default: m.ExamResultsPage })));
const StudentResultsPage = lazy(() => import('@/features/exams/pages/student-results-page').then((m) => ({ default: m.StudentResultsPage })));

export const examsRoutes: RouteObject[] = [
  { path: '/exams', element: <RequirePermission permission="exams:view"><ExamsPage /></RequirePermission> },
  { path: '/exams/:examId/marks', element: <RequirePermission permission="exams:enter_marks"><MarksEntryPage /></RequirePermission> },
  { path: '/exams/:examId/results', element: <RequirePermission permission="exams:view"><ExamResultsPage /></RequirePermission> },
  { path: '/students/results', element: <RequirePermission permission="exams:view"><StudentResultsPage /></RequirePermission> },
];
