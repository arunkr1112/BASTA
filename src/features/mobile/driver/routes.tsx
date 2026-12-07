import type { RouteObject } from 'react-router';

import { CalendarPage } from '@/features/calendar/pages/calendar-page';

import { DriverCheckPage } from './pages/driver-check-page';
import { DriverHomePage } from './pages/driver-home-page';
import { DriverSosPage } from './pages/driver-sos-page';
import { DriverStudentsPage } from './pages/driver-students-page';
import { DriverTripPage } from './pages/driver-trip-page';

/**
 * Driver mobile app routes, declared RELATIVE to the `/driver` prefix
 * (see src/app/router.tsx: a pathless layout route sits between the prefix
 * and these children).
 */
export const driverRoutes: RouteObject[] = [
  { index: true, element: <DriverHomePage /> },
  { path: 'calendar', element: <CalendarPage /> },
  { path: 'check', element: <DriverCheckPage /> },
  { path: 'trip', element: <DriverTripPage /> },
  { path: 'sos', element: <DriverSosPage /> },
  { path: 'students', element: <DriverStudentsPage /> },
];
