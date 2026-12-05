import type { RouteObject } from 'react-router';

import { studentsRoutes } from '@/features/students/routes';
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
  desktop: [...studentsRoutes],
  mobile: {},
};
