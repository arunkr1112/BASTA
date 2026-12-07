import type { RouteObject } from 'react-router';

import { CalendarPage } from '@/features/calendar/pages/calendar-page';

import { TeacherAttendancePage } from './pages/teacher-attendance-page';
import { TeacherHomePage } from './pages/teacher-home-page';
import { TeacherHomeworkPage } from './pages/teacher-homework-page';
import { TeacherLeavePage } from './pages/teacher-leave-page';
import { TeacherLessonPlansPage } from './pages/teacher-lesson-plans-page';
import { TeacherMarksPage } from './pages/teacher-marks-page';
import { TeacherMorePage } from './pages/teacher-more-page';
import { TeacherNoticesPage } from './pages/teacher-notices-page';
import { TeacherOnlinePage } from './pages/teacher-online-page';
import { TeacherProfilePage } from './pages/teacher-profile-page';
import { TeacherTimetablePage } from './pages/teacher-timetable-page';

/**
 * Teacher mobile app routes, declared RELATIVE to the `/teacher` prefix
 * (see src/app/router.tsx: a pathless layout route sits between the prefix
 * and these children).
 */
export const teacherRoutes: RouteObject[] = [
  { index: true, element: <TeacherHomePage /> },
  { path: 'calendar', element: <CalendarPage /> },
  { path: 'attendance', element: <TeacherAttendancePage /> },
  { path: 'marks', element: <TeacherMarksPage /> },
  { path: 'homework', element: <TeacherHomeworkPage /> },
  { path: 'more', element: <TeacherMorePage /> },
  { path: 'profile', element: <TeacherProfilePage /> },
  { path: 'leave', element: <TeacherLeavePage /> },
  { path: 'notices', element: <TeacherNoticesPage /> },
  { path: 'timetable', element: <TeacherTimetablePage /> },
  { path: 'online', element: <TeacherOnlinePage /> },
  { path: 'lesson-plans', element: <TeacherLessonPlansPage /> },
];
