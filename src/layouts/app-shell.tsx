import { Suspense } from 'react';
import { Outlet } from 'react-router';

import { ErrorBoundary } from '@/components/error-boundary';
import { PageSkeleton } from '@/components/loading-state';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { SessionScopeBanner } from '@/layouts/session-scope-banner';
import { Sidebar } from '@/layouts/sidebar';
import { Topbar } from '@/layouts/topbar';
import { useUi } from '@/store/ui';

/** Desktop shell: fixed sidebar on large screens, sheet drawer on small screens. */
export function AppShell() {
  const mobileNavOpen = useUi((s) => s.mobileNavOpen);
  const setMobileNav = useUi((s) => s.setMobileNav);

  return (
    <div className="flex min-h-dvh bg-background">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 lg:block">
        <Sidebar />
      </aside>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNav}>
        <SheetContent side="left" className="w-72 bg-card p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Sidebar onNavigate={() => setMobileNav(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMobileNav(true)} />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8" id="main">
          <SessionScopeBanner />
          <ErrorBoundary>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
