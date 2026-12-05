import { Megaphone } from 'lucide-react';
import { useSearchParams } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useNotices } from '@/features/communication/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDate, formatDateShort } from '@/lib/format';

import { useStudentContext } from '../lib';

export function StudentNoticesPage() {
  const ctx = useStudentContext();
  const notices = useNotices({ status: 'Published' });
  const [params, setParams] = useSearchParams();
  const openId = params.get('id');

  const list = [...(notices.data ?? [])]
    .filter((n) => n.audience === 'All' || n.audience === 'Students' || n.audience === `class:${ctx.classId}` || n.audience === `section:${ctx.sectionId}`)
    .sort((a, b) => b.publishOn.localeCompare(a.publishOn));
  const open = list.find((n) => n.id === openId) ?? null;

  return (
    <MobilePage title="Notices" back>
      {ctx.isLoading || notices.isLoading ? (
        <CardSkeleton />
      ) : ctx.isError || notices.isError ? (
        <ErrorState onRetry={() => void Promise.all([ctx.refetch(), notices.refetch()])} />
      ) : list.length === 0 ? (
        <EmptyState icon={Megaphone} title="No notices yet" />
      ) : (
        <PhoneCard>
          <ul className="divide-y divide-line">
            {list.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className="flex w-full items-start gap-3 py-2.5 text-left hover:bg-muted"
                  onClick={() => setParams({ id: n.id }, { replace: true })}
                  data-testid={`student-notice-${n.id}`}
                >
                  <Megaphone className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{n.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {n.category} · {formatDateShort(n.publishOn)}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </PhoneCard>
      )}

      <Dialog open={!!open} onOpenChange={(o) => !o && setParams({}, { replace: true })}>
        <DialogContent>
          {open ? (
            <>
              <DialogHeader>
                <DialogTitle>{open.title}</DialogTitle>
                <DialogDescription>
                  {open.category} · {formatDate(open.publishOn)}
                </DialogDescription>
              </DialogHeader>
              <p className="text-sm whitespace-pre-wrap">{open.body}</p>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </MobilePage>
  );
}
