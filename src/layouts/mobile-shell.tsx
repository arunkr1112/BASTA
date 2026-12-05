import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router';

import { MOBILE_NAV } from '@/app/navigation';
import { ErrorBoundary } from '@/components/error-boundary';
import { PageSkeleton } from '@/components/loading-state';
import { cn } from '@/lib/utils';
import { useSession } from '@/store/session';

/**
 * Phone-style shell for parent, teacher, student and driver.
 * Renders full-bleed on phones and as a centred 440px device frame on larger screens,
 * matching the prototype's "#papp" layout.
 */
export function MobileShell() {
  const user = useSession((s) => s.user);
  const role = user?.activeRole;
  const tabs = role && role in MOBILE_NAV ? MOBILE_NAV[role as keyof typeof MOBILE_NAV] : [];

  return (
    <div className="min-h-dvh bg-paper-2 sm:py-6">
      <div className="relative mx-auto flex min-h-dvh w-full flex-col bg-background sm:min-h-[calc(100dvh-3rem)] sm:max-w-[440px] sm:overflow-hidden sm:rounded-[28px] sm:border sm:border-line sm:shadow-xl">
        <main className="flex-1 overflow-y-auto px-4 pt-4 pb-24" id="main">
          <ErrorBoundary>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
        {tabs.length ? (
          <nav
            aria-label="Primary"
            className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 backdrop-blur sm:absolute"
          >
            <ul className="mx-auto flex max-w-[440px] items-stretch justify-around px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              {tabs.map((t) => {
                const Icon = t.icon;
                return (
                  <li key={t.to} className="flex-1">
                    <NavLink
                      to={t.to}
                      end={t.end}
                      className={({ isActive }) =>
                        cn(
                          'flex flex-col items-center gap-0.5 rounded-lg py-1 text-[11px] font-medium transition-colors',
                          isActive ? 'text-navy' : 'text-muted-foreground hover:text-foreground',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className={cn(
                              'flex h-7 w-12 items-center justify-center rounded-full',
                              isActive && 'bg-navy/10',
                            )}
                          >
                            <Icon className="size-[18px]" aria-hidden />
                          </span>
                          {t.label}
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </nav>
        ) : null}
      </div>
    </div>
  );
}
