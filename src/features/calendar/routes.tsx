import { lazy } from 'react';
import type { RouteObject } from 'react-router';

const Calendar = lazy(() => import('@/features/calendar/pages/calendar-page').then((m) => ({ default: m.CalendarPage })));

/**
 * Available to every signed-in role (no permission gate — matches the
 * ungated "Calendar" entry already in `src/app/navigation.ts`).
 */
export const calendarRoutes: RouteObject[] = [{ path: '/calendar', element: <Calendar /> }];
