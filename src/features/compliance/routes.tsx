import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Dashboard = lazy(() => import('@/features/compliance/pages/compliance-dashboard-page').then((m) => ({ default: m.ComplianceDashboardPage })));
const Udise = lazy(() => import('@/features/compliance/pages/udise-page').then((m) => ({ default: m.UdisePage })));
const Certificates = lazy(() => import('@/features/compliance/pages/certificates-page').then((m) => ({ default: m.CertificatesPage })));
const RteReturns = lazy(() => import('@/features/compliance/pages/rte-returns-page').then((m) => ({ default: m.RteReturnsPage })));

export const complianceRoutes: RouteObject[] = [
  { path: '/compliance/dashboard', element: <RequirePermission permission="compliance:view"><Dashboard /></RequirePermission> },
  { path: '/compliance/udise', element: <RequirePermission permission="compliance:view"><Udise /></RequirePermission> },
  { path: '/compliance/affiliation', element: <RequirePermission permission="compliance:view"><Certificates scope="affiliation" /></RequirePermission> },
  { path: '/compliance/safety', element: <RequirePermission permission="compliance:view"><Certificates scope="safety" /></RequirePermission> },
  { path: '/compliance/rte', element: <RequirePermission permission="compliance:view"><RteReturns /></RequirePermission> },
];
