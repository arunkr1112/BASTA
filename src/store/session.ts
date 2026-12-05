import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import type { Role, SessionUser } from '@/types/auth';
import { ROLE_META } from '@/types/auth';

interface SessionState {
  user: SessionUser | null;
  signIn: (user: SessionUser) => void;
  signOut: () => void;
  switchRole: (role: Role) => void;
}

/**
 * Demo session. This is NOT authentication — it only decides which
 * navigation and layout to show. The future Spring Boot backend owns auth.
 */
export const useSession = create<SessionState>()(
  persist(
    (set, get) => ({
      user: null,
      signIn: (user) => set({ user }),
      signOut: () => set({ user: null }),
      switchRole: (role) => {
        const user = get().user;
        if (!user || !user.roles.includes(role)) return;
        set({ user: { ...user, activeRole: role } });
      },
    }),
    {
      name: 'vidyalaya.session.v1',
      storage: createJSONStorage(() => window.localStorage),
      partialize: (s) => ({ user: s.user }),
    },
  ),
);

export function useActiveRole(): Role | null {
  return useSession((s) => s.user?.activeRole ?? null);
}

export function homeFor(role: Role): string {
  return ROLE_META[role].home;
}
