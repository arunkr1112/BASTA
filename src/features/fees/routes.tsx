import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Dashboard = lazy(() => import('@/features/fees/pages/finance-dashboard-page').then((m) => ({ default: m.FinanceDashboardPage })));
const Collect = lazy(() => import('@/features/fees/pages/fee-collection-page').then((m) => ({ default: m.FeeCollectionPage })));
const Dues = lazy(() => import('@/features/fees/pages/dues-page').then((m) => ({ default: m.DuesPage })));
const Concessions = lazy(() => import('@/features/fees/pages/concessions-page').then((m) => ({ default: m.ConcessionsPage })));
const Receipts = lazy(() => import('@/features/fees/pages/receipts-page').then((m) => ({ default: m.ReceiptsPage })));
const Expenses = lazy(() => import('@/features/fees/pages/expenses-page').then((m) => ({ default: m.ExpensesPage })));
const Structure = lazy(() => import('@/features/fees/pages/fee-structure-page').then((m) => ({ default: m.FeeStructurePage })));
const Reports = lazy(() => import('@/features/fees/pages/reports-page').then((m) => ({ default: m.ReportsPage })));

/** Paths mirror the Finance group in src/app/navigation.ts. */
export const feesRoutes: RouteObject[] = [
  { path: '/finance/dashboard', element: <RequirePermission permission="fees:view"><Dashboard /></RequirePermission> },
  { path: '/finance/collect', element: <RequirePermission permission="fees:collect"><Collect /></RequirePermission> },
  { path: '/finance/dues', element: <RequirePermission permission="fees:view"><Dues /></RequirePermission> },
  { path: '/finance/concessions', element: <RequirePermission permission="fees:view"><Concessions /></RequirePermission> },
  { path: '/finance/receipts', element: <RequirePermission permission="fees:view"><Receipts /></RequirePermission> },
  { path: '/finance/expenses', element: <RequirePermission permission="fees:edit"><Expenses /></RequirePermission> },
  { path: '/finance/structure', element: <RequirePermission permission="fees:edit"><Structure /></RequirePermission> },
  { path: '/finance/reports', element: <RequirePermission permission="fees:report"><Reports /></RequirePermission> },
];
