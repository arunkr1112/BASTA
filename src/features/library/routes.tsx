import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Dashboard = lazy(() => import('@/features/library/pages/library-dashboard-page').then((m) => ({ default: m.LibraryDashboardPage })));
const Catalogue = lazy(() => import('@/features/library/pages/book-catalogue-page').then((m) => ({ default: m.BookCataloguePage })));
const Circulation = lazy(() => import('@/features/library/pages/circulation-page').then((m) => ({ default: m.CirculationPage })));
const Members = lazy(() => import('@/features/library/pages/members-page').then((m) => ({ default: m.MembersPage })));
const Fines = lazy(() => import('@/features/library/pages/fines-page').then((m) => ({ default: m.FinesPage })));
const Digital = lazy(() => import('@/features/library/pages/digital-library-page').then((m) => ({ default: m.DigitalLibraryPage })));

export const libraryRoutes: RouteObject[] = [
  { path: '/library/dashboard', element: <RequirePermission permission="library:view"><Dashboard /></RequirePermission> },
  { path: '/library/catalogue', element: <RequirePermission permission="library:view"><Catalogue /></RequirePermission> },
  { path: '/library/circulation', element: <RequirePermission permission="library:issue"><Circulation /></RequirePermission> },
  { path: '/library/members', element: <RequirePermission permission="library:view"><Members /></RequirePermission> },
  { path: '/library/fines', element: <RequirePermission permission="library:view"><Fines /></RequirePermission> },
  { path: '/library/digital', element: <RequirePermission permission="library:view"><Digital /></RequirePermission> },
];
