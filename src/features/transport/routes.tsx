import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Dashboard = lazy(() => import('@/features/transport/pages/transport-dashboard-page').then((m) => ({ default: m.TransportDashboardPage })));
const Routes = lazy(() => import('@/features/transport/pages/transport-routes-page').then((m) => ({ default: m.TransportRoutesPage })));
const Vehicles = lazy(() => import('@/features/transport/pages/transport-vehicles-page').then((m) => ({ default: m.TransportVehiclesPage })));
const Allocation = lazy(() => import('@/features/transport/pages/transport-allocation-page').then((m) => ({ default: m.TransportAllocationPage })));
const Tracking = lazy(() => import('@/features/transport/pages/transport-tracking-page').then((m) => ({ default: m.TransportTrackingPage })));
const Fees = lazy(() => import('@/features/transport/pages/transport-fees-page').then((m) => ({ default: m.TransportFeesPage })));
const Compliance = lazy(() => import('@/features/transport/pages/transport-compliance-page').then((m) => ({ default: m.TransportCompliancePage })));

export const transportRoutes: RouteObject[] = [
  { path: '/transport/dashboard', element: <RequirePermission permission="transport:view"><Dashboard /></RequirePermission> },
  { path: '/transport/routes', element: <RequirePermission permission="transport:view"><Routes /></RequirePermission> },
  { path: '/transport/vehicles', element: <RequirePermission permission="transport:view"><Vehicles /></RequirePermission> },
  { path: '/transport/allocation', element: <RequirePermission permission="transport:allocate"><Allocation /></RequirePermission> },
  { path: '/transport/tracking', element: <RequirePermission permission="transport:track"><Tracking /></RequirePermission> },
  { path: '/transport/fees', element: <RequirePermission permission="transport:view"><Fees /></RequirePermission> },
  { path: '/transport/compliance', element: <RequirePermission permission="transport:view"><Compliance /></RequirePermission> },
];
