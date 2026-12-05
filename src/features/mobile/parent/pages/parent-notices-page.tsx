import { Megaphone } from 'lucide-react';
import { useSearchParams } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useNotices } from '@/features/communication/hooks';
import { ParentPage } from '@/features/mobile/parent/components/parent-page';
import { noticeForChild } from '@/features/mobile/parent/utils';
import { PhoneCard } from '@/layouts/mobile-page';
import { formatDate, formatDateShort } from '@/lib/format';

export function ParentNoticesPage() {
  return (
    <ParentPage title="Notices" back hideSwitcher>
      {(ctx) => <NoticesBody classId={ctx.classId} sectionId={ctx.sectionId} />}
    </ParentPage>
  );
}

function NoticesBody({ classId, sectionId }: { classId?: string; sectionId?: string }) {
  const notices = useNotices({ status: 'Published' });
  const [params, setParams] = useSearchParams();
  const openId = params.get('id');

  if (notices.isLoading) return <CardSkeleton />;
  if (notices.isError) return <ErrorState onRetry={() => notices.refetch()} />;

  const list = [...(notices.data ?? [])].filter((n) => noticeForChild(n, classId, sectionId)).sort((a, b) => b.publishOn.localeCompare(a.publishOn));
  const open = list.find((n) => n.id === openId) ?? null;

  if (list.length === 0) return <EmptyState icon={Megaphone} title="No notices yet" />;

  return (
    <>
      <PhoneCard>
        <ul className="divide-y divide-line">
          {list.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                className="flex w-full items-start gap-3 py-2.5 text-left hover:bg-muted"
                onClick={() =>
                  setParams(
                    (prev) => {
                      const next = new URLSearchParams(prev);
                      next.set('id', n.id);
                      return next;
                    },
                    { replace: true },
                  )
                }
                data-testid={`parent-notice-${n.id}`}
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

      <Dialog
        open={!!open}
        onOpenChange={(o) =>
          !o &&
          setParams(
            (prev) => {
              const next = new URLSearchParams(prev);
              next.delete('id');
              return next;
            },
            { replace: true },
          )
        }
      >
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
    </>
  );
}
