import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * Academic session (school year) scoping.
 *
 * Every piece of domain data belongs to exactly one academic session. KPIs,
 * boards and lists must show a single session at a time — never a mix across
 * sessions. This mirrors how the future Spring Boot backend will partition
 * tables by `session_id` (and keeps data migration / archival simple).
 *
 * The `current` session is the live one the school is operating in. Users who
 * hold the `sessions:switch` permission may point the UI at a past session to
 * review history (read-only); everyone else is pinned to the current session
 * and the switcher is hidden — to them, no other session appears to exist.
 */
export interface AcademicSession {
  id: string;
  /** Display label, e.g. "2026–27" */
  label: string;
  /** Calendar year the session starts in */
  startYear: number;
  /** The live, operational session */
  current: boolean;
}

/** Newest first. The `current` flag marks the live session. */
export const ACADEMIC_SESSIONS: AcademicSession[] = [
  { id: 'SESS-2026', label: '2026–27', startYear: 2026, current: true },
  { id: 'SESS-2025', label: '2025–26', startYear: 2025, current: false },
  { id: 'SESS-2024', label: '2024–25', startYear: 2024, current: false },
  { id: 'SESS-2023', label: '2023–24', startYear: 2023, current: false },
];

export const CURRENT_SESSION: AcademicSession =
  ACADEMIC_SESSIONS.find((s) => s.current) ?? ACADEMIC_SESSIONS[0];

interface AcademicSessionState {
  /** The session the UI is currently scoped to. */
  selectedId: string;
  select: (id: string) => void;
  reset: () => void;
}

export const useAcademicSessionStore = create<AcademicSessionState>()(
  persist(
    (set) => ({
      selectedId: CURRENT_SESSION.id,
      select: (id) => {
        if (ACADEMIC_SESSIONS.some((s) => s.id === id)) set({ selectedId: id });
      },
      reset: () => set({ selectedId: CURRENT_SESSION.id }),
    }),
    {
      name: 'vidyalaya.academic-session.v1',
      storage: createJSONStorage(() => window.localStorage),
    },
  ),
);

export function getSessionById(id: string): AcademicSession {
  return ACADEMIC_SESSIONS.find((s) => s.id === id) ?? CURRENT_SESSION;
}
