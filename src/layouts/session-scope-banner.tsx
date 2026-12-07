import { History } from 'lucide-react';

import { useActiveSession } from '@/features/access/hooks/use-active-session';

/**
 * Shown across the board whenever the admin has scoped the UI to a past
 * academic session. Makes it unmistakable that every KPI, list and board below
 * reflects that one session's data and is read-only history.
 */
export function SessionScopeBanner() {
  const { isHistory, session, current, select } = useActiveSession();
  if (!isHistory) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-orange/40 bg-orange/10 px-3 py-2 text-sm text-ink-2">
      <History className="size-4 shrink-0 text-orange" />
      <span>
        Viewing <strong className="font-semibold">session {session.label}</strong> — this is past, read-only
        history. All data below is scoped to this session only.
      </span>
      <button
        type="button"
        onClick={() => select(current.id)}
        className="ml-auto rounded-md border border-orange/40 px-2 py-1 text-xs font-semibold text-orange hover:bg-orange/15"
      >
        Back to current ({current.label})
      </button>
    </div>
  );
}
