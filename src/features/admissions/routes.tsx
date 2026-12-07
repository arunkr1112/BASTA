import { lazy } from 'react';
import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/app/guards';

const Admissions = lazy(() => import('@/features/admissions/pages/admissions-page').then((m) => ({ default: m.AdmissionsPage })));
const EnquiryDetail = lazy(() => import('@/features/admissions/pages/enquiry-detail-page').then((m) => ({ default: m.EnquiryDetailPage })));
const TakeAdmission = lazy(() => import('@/features/admissions/pages/take-admission-page').then((m) => ({ default: m.TakeAdmissionPage })));

export const admissionsRoutes: RouteObject[] = [
  { path: '/admissions', element: <RequirePermission permission="admissions:view"><Admissions /></RequirePermission> },
  { path: '/admissions/take', element: <RequirePermission permission="admissions:create"><TakeAdmission /></RequirePermission> },
  { path: '/admissions/:id', element: <RequirePermission permission="admissions:view"><EnquiryDetail /></RequirePermission> },
];
