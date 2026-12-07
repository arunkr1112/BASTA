import type { RouteObject } from 'react-router';

import { academicsStructureRoutes } from '@/features/academics/routes';
import { academicsContentRoutes } from '@/features/academics/routes-content';
import { accessRoutes } from '@/features/access/routes';
import { admissionsRoutes } from '@/features/admissions/routes';
import { feesRoutes } from '@/features/fees/routes';
import { healthRoutes } from '@/features/health/routes';
import { hostelRoutes } from '@/features/hostel/routes';
import { approvalsRoutes } from '@/features/approvals/routes';
import { attendanceRoutes } from '@/features/attendance/routes';
import { calendarRoutes } from '@/features/calendar/routes';
import { communicationRoutes } from '@/features/communication/routes';
import { complianceRoutes } from '@/features/compliance/routes';
import { dashboardRoutes } from '@/features/dashboard/routes';
import { examsRoutes } from '@/features/exams/routes';
import { inventoryRoutes } from '@/features/inventory/routes';
import { libraryRoutes } from '@/features/library/routes';
import { reportsRoutes } from '@/features/reports/routes';
import { schoolRoutes } from '@/features/school/routes';
import { settingsAdminRoutes } from '@/features/settings/routes';
import { staffRoutes } from '@/features/staff/routes';
import { studentsRoutes } from '@/features/students/routes';
import { transportRoutes } from '@/features/transport/routes';
import { teacherRoutes } from '@/features/mobile/teacher/routes';
import { parentRoutes } from '@/features/mobile/parent/routes';
import { studentRoutes } from '@/features/mobile/student/routes';
import { driverRoutes } from '@/features/mobile/driver/routes';
import type { Role } from '@/types/auth';

/**
 * Feature route registry. Each feature contributes its routes here as it is
 * implemented; anything not listed falls back to a placeholder generated from
 * the navigation config (see router.tsx).
 */
export const featureRoutes: {
  desktop: RouteObject[];
  mobile: Partial<Record<Extract<Role, 'teacher' | 'parent' | 'student' | 'driver'>, RouteObject[]>>;
} = {
  desktop: [
    ...dashboardRoutes,
    ...calendarRoutes,
    ...approvalsRoutes,
    ...studentsRoutes,
    ...admissionsRoutes,
    ...attendanceRoutes,
    ...staffRoutes,
    ...academicsStructureRoutes,
    ...academicsContentRoutes,
    ...schoolRoutes,
    ...feesRoutes,
    ...accessRoutes,
    ...libraryRoutes,
    ...settingsAdminRoutes,
    ...transportRoutes,
    ...communicationRoutes,
    ...examsRoutes,
    ...reportsRoutes,
    ...inventoryRoutes,
    ...hostelRoutes,
    ...complianceRoutes,
    ...healthRoutes,
  ],
  mobile: {
    teacher: teacherRoutes,
    parent: parentRoutes,
    student: studentRoutes,
    driver: driverRoutes,
  },
};
