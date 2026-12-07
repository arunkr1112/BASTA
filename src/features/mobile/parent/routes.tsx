import type { RouteObject } from 'react-router';

import { CalendarPage } from '@/features/calendar/pages/calendar-page';

import { ParentAttendancePage } from './pages/parent-attendance-page';
import { ParentFeesPage } from './pages/parent-fees-page';
import { ParentHealthPage } from './pages/parent-health-page';
import { ParentHomePage } from './pages/parent-home-page';
import { ParentMorePage } from './pages/parent-more-page';
import { ParentNoticesPage } from './pages/parent-notices-page';
import { ParentProfilePage } from './pages/parent-profile-page';
import { ParentPtmPage } from './pages/parent-ptm-page';
import { ParentRequestsPage } from './pages/parent-requests-page';
import { ParentResultsPage } from './pages/parent-results-page';
import { ParentTransportPage } from './pages/parent-transport-page';

/**
 * Parent mobile app routes, declared RELATIVE to the `/parent` prefix
 * (see src/app/router.tsx: a pathless layout route sits between the prefix
 * and these children). "More" sub-pages are nested so Home's deep links
 * (`/parent/more/ptm`, `/parent/more/transport`, …) resolve.
 */
export const parentRoutes: RouteObject[] = [
  { index: true, element: <ParentHomePage /> },
  { path: 'calendar', element: <CalendarPage /> },
  { path: 'attendance', element: <ParentAttendancePage /> },
  { path: 'results', element: <ParentResultsPage /> },
  { path: 'fees', element: <ParentFeesPage /> },
  {
    path: 'more',
    children: [
      { index: true, element: <ParentMorePage /> },
      { path: 'transport', element: <ParentTransportPage /> },
      { path: 'notices', element: <ParentNoticesPage /> },
      { path: 'ptm', element: <ParentPtmPage /> },
      { path: 'requests', element: <ParentRequestsPage /> },
      { path: 'health', element: <ParentHealthPage /> },
      { path: 'profile', element: <ParentProfilePage /> },
    ],
  },
];
