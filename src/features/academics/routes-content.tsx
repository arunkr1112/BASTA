import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Dashboard = lazy(() => import('@/features/academics/pages/academic-dashboard-page').then((m) => ({ default: m.AcademicDashboardPage })));
const Timetable = lazy(() => import('@/features/academics/pages/timetable-page').then((m) => ({ default: m.TimetablePage })));
const Calendar = lazy(() => import('@/features/academics/pages/calendar-page').then((m) => ({ default: m.CalendarPage })));
const Syllabus = lazy(() => import('@/features/academics/pages/syllabus-page').then((m) => ({ default: m.SyllabusPage })));
const Homework = lazy(() => import('@/features/academics/pages/homework-page').then((m) => ({ default: m.HomeworkPage })));
const OnlineLearning = lazy(() => import('@/features/academics/pages/online-learning-page').then((m) => ({ default: m.OnlineLearningPage })));

/** Content pages: dashboard, calendar, syllabus & lesson plans, homework, online learning. */
export const academicsContentRoutes: RouteObject[] = [
  { path: '/academics/dashboard', element: <RequirePermission permission="academics:view"><Dashboard /></RequirePermission> },
  { path: '/academics/timetable', element: <RequirePermission permission="academics:view"><Timetable /></RequirePermission> },
  { path: '/academics/calendar', element: <RequirePermission permission="academics:view"><Calendar /></RequirePermission> },
  { path: '/academics/syllabus', element: <RequirePermission permission="academics:view"><Syllabus /></RequirePermission> },
  { path: '/academics/homework', element: <RequirePermission permission="academics:view"><Homework /></RequirePermission> },
  { path: '/academics/online', element: <RequirePermission permission="academics:view"><OnlineLearning /></RequirePermission> },
];
