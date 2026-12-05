import { lazy } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';

import { DESKTOP_NAV, MOBILE_NAV } from '@/app/navigation';
import { RedirectHome, RequireAuth, RequireRolePrefix, RequireShell } from '@/app/guards';
import { AppShell } from '@/layouts/app-shell';
import { MobileShell } from '@/layouts/mobile-shell';
import { ModulePlaceholderPage } from '@/features/shared/pages/module-placeholder';
import { featureRoutes } from '@/app/routes';

const LandingPage = lazy(() =>
  import('@/features/auth/pages/landing-page').then((m) => ({ default: m.LandingPage })),
);
const LoginPage = lazy(() =>
  import('@/features/auth/pages/login-page').then((m) => ({ default: m.LoginPage })),
);
const NotFoundPage = lazy(() =>
  import('@/features/auth/pages/not-found-page').then((m) => ({ default: m.NotFoundPage })),
);

/** Phase planning for modules not yet implemented; keeps every nav link resolvable. */
const PHASE_BY_GROUP: Record<string, number> = {
  overview: 2,
  students: 3,
  staff: 3,
  academics: 4,
  finance: 3,
  transport: 4,
  library: 4,
  inventory: 5,
  hostel: 5,
  health: 5,
  communication: 4,
  compliance: 5,
  reports: 5,
  settings: 5,
};

const implemented = new Set(collectPaths(featureRoutes.desktop));

function collectPaths(routes: RouteObject[], base = ''): string[] {
  const out: string[] = [];
  for (const r of routes) {
    const path = r.path ? (r.path.startsWith('/') ? r.path : `${base}/${r.path}`) : base;
    if (r.path) out.push(path.replace(/\/+/g, '/'));
    if (r.children) out.push(...collectPaths(r.children, path));
  }
  return out;
}

const placeholderDesktop: RouteObject[] = DESKTOP_NAV.flatMap((g) =>
  g.items
    .filter((it) => !implemented.has(it.to))
    .map((it) => ({
      path: it.to,
      element: <ModulePlaceholderPage phase={PHASE_BY_GROUP[g.id] ?? 5} />,
    })),
);

/**
 * Mobile routes are declared RELATIVE to their role prefix (index for home,
 * `attendance` for /teacher/attendance) because a pathless layout route sits
 * between the prefix and its children.
 */
const mobileRoleRoutes: RouteObject[] = (Object.keys(MOBILE_NAV) as (keyof typeof MOBILE_NAV)[]).map(
  (role) => {
    const base = `/${role}`;
    const real = featureRoutes.mobile[role] ?? [];
    const realPaths = new Set(collectPaths(real, base));
    if (real.some((r) => r.index)) realPaths.add(base);
    const tabs: RouteObject[] = MOBILE_NAV[role]
      .filter((t) => !realPaths.has(t.to))
      .map((t) => {
        const rel = t.to.slice(base.length).replace(/^\//, '');
        const element = <ModulePlaceholderPage phase={role === 'driver' ? 4 : 3} />;
        return rel ? { path: rel, element } : { index: true, element };
      });
    return {
      path: role,
      element: <RequireRolePrefix role={role} />,
      children: [{ element: <MobileShell />, children: [...real, ...tabs] }],
    };
  },
);

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      { path: '/home', element: <RedirectHome /> },
      {
        element: <RequireShell shell="desktop" />,
        children: [
          {
            element: <AppShell />,
            children: [...featureRoutes.desktop, ...placeholderDesktop, { path: '*', element: <NotFoundPage /> }],
          },
        ],
      },
      {
        element: <RequireShell shell="mobile" />,
        children: mobileRoleRoutes,
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);
