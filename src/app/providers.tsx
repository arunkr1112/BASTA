import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';

import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { setActor } from '@/services/actor';
import { RepositoryProvider } from '@/services/repository-provider';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';

function ThemeEffect() {
  const theme = useUi((s) => s.theme);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);
  return null;
}

/** Keeps the repository layer's notion of "who is acting" in sync with the demo session. */
function ActorSync() {
  const user = useSession((s) => s.user);
  useEffect(() => {
    setActor(user ? { id: user.staffId ?? user.id, name: user.name, role: user.activeRole } : null);
  }, [user]);
  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <RepositoryProvider>
        <TooltipProvider>
          <ThemeEffect />
          <ActorSync />
          {children}
          <Toaster />
        </TooltipProvider>
      </RepositoryProvider>
    </QueryClientProvider>
  );
}
