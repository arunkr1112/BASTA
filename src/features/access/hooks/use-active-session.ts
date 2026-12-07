import { usePermissions } from '@/features/access/hooks/use-permissions';
import {
  ACADEMIC_SESSIONS,
  CURRENT_SESSION,
  getSessionById,
  useAcademicSessionStore,
  type AcademicSession,
} from '@/store/academic-session';

export interface ActiveSession {
  /** The session every query/board should be scoped to right now. */
  session: AcademicSession;
  /** The live, operational session. */
  current: AcademicSession;
  /** True when viewing a past (non-current) session — treat data as read-only history. */
  isHistory: boolean;
  /** Whether this user may switch sessions at all. */
  canSwitch: boolean;
  /** Sessions this user is allowed to see. Non-switchers see only the current one. */
  options: AcademicSession[];
  select: (id: string) => void;
}

/**
 * Resolves the academic session the UI must scope to, enforcing the
 * `sessions:switch` permission. A user without it is pinned to the current
 * session and sees no others — as if no other session existed.
 */
export function useActiveSession(): ActiveSession {
  const perms = usePermissions();
  const canSwitch = perms.has('sessions:switch');
  const selectedId = useAcademicSessionStore((s) => s.selectedId);
  const select = useAcademicSessionStore((s) => s.select);

  const session = canSwitch ? getSessionById(selectedId) : CURRENT_SESSION;

  return {
    session,
    current: CURRENT_SESSION,
    isHistory: session.id !== CURRENT_SESSION.id,
    canSwitch,
    options: canSwitch ? ACADEMIC_SESSIONS : [CURRENT_SESSION],
    select,
  };
}

/** Convenience: just the active session id, for scoping repository queries. */
export function useActiveSessionId(): string {
  return useActiveSession().session.id;
}
