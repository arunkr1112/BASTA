import type { RouteObject } from 'react-router';

import { CalendarPage } from '@/features/calendar/pages/calendar-page';

import { StudentAttendancePage } from './pages/student-attendance-page';
import { StudentFeesPage } from './pages/student-fees-page';
import { StudentHomePage } from './pages/student-home-page';
import { StudentHomeworkPage } from './pages/student-homework-page';
import { StudentMaterialsPage } from './pages/student-materials-page';
import { StudentMorePage } from './pages/student-more-page';
import { StudentNoticesPage } from './pages/student-notices-page';
import { StudentProfilePage } from './pages/student-profile-page';
import { StudentResultsPage } from './pages/student-results-page';
import { StudentTimetablePage } from './pages/student-timetable-page';

/**
 * Student mobile app routes, declared RELATIVE to the `/student` prefix
 * (see src/app/router.tsx: a pathless layout route sits between the prefix
 * and these children). "More" sub-pages are nested under `more`.
 */
export const studentRoutes: RouteObject[] = [
  { index: true, element: <StudentHomePage /> },
  { path: 'calendar', element: <CalendarPage /> },
  { path: 'timetable', element: <StudentTimetablePage /> },
  { path: 'homework', element: <StudentHomeworkPage /> },
  { path: 'results', element: <StudentResultsPage /> },
  {
    path: 'more',
    children: [
      { index: true, element: <StudentMorePage /> },
      { path: 'profile', element: <StudentProfilePage /> },
      { path: 'attendance', element: <StudentAttendancePage /> },
      { path: 'fees', element: <StudentFeesPage /> },
      { path: 'notices', element: <StudentNoticesPage /> },
      { path: 'materials', element: <StudentMaterialsPage /> },
    ],
  },
];
