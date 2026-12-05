import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Integrations = lazy(() => import('@/features/settings/pages/integrations-page').then((m) => ({ default: m.IntegrationsPage })));
const DataImport = lazy(() => import('@/features/settings/pages/data-import-page').then((m) => ({ default: m.DataImportPage })));
const AuditLogs = lazy(() => import('@/features/settings/pages/audit-logs-page').then((m) => ({ default: m.AuditLogsPage })));
const BackupPrivacy = lazy(() => import('@/features/settings/pages/backup-privacy-page').then((m) => ({ default: m.BackupPrivacyPage })));
const Billing = lazy(() => import('@/features/settings/pages/billing-page').then((m) => ({ default: m.BillingPage })));
const YearRollover = lazy(() => import('@/features/settings/pages/year-rollover-page').then((m) => ({ default: m.YearRolloverPage })));
const Support = lazy(() => import('@/features/settings/pages/support-page').then((m) => ({ default: m.SupportPage })));

export const settingsAdminRoutes: RouteObject[] = [
  { path: '/settings/integrations', element: <RequirePermission permission="settings:integrations"><Integrations /></RequirePermission> },
  { path: '/settings/import', element: <RequirePermission permission="settings:edit_school"><DataImport /></RequirePermission> },
  { path: '/settings/audit', element: <RequirePermission permission="audit:view"><AuditLogs /></RequirePermission> },
  { path: '/settings/privacy', element: <RequirePermission permission="settings:edit_school"><BackupPrivacy /></RequirePermission> },
  { path: '/settings/billing', element: <RequirePermission permission="settings:edit_school"><Billing /></RequirePermission> },
  { path: '/settings/rollover', element: <RequirePermission permission="settings:edit_school"><YearRollover /></RequirePermission> },
  { path: '/settings/support', element: <RequirePermission permission="settings:view"><Support /></RequirePermission> },
];
