import { KeyValueList } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAudienceLabel } from '@/features/communication/components/audience-picker';
import { ChannelChips } from '@/features/communication/components/channel-chips';
import type { Notice } from '@/features/communication/types';
import { formatDate, formatPercent } from '@/lib/format';

interface NoticePreviewSheetProps {
  notice?: Notice;
  onClose: () => void;
}

/** Read-only preview of a notice as parents would see it in the app. */
export function NoticePreviewSheet({ notice, onClose }: NoticePreviewSheetProps) {
  const label = useAudienceLabel();
  const n = notice;
  const readRate = n && n.sentTo ? formatPercent((n.readCount / n.sentTo) * 100) : '—';
  return (
    <Sheet open={!!n} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg" data-testid="notice-sheet">
        <SheetHeader className="pr-10">
          <div className="flex flex-wrap items-center gap-2">
            <SheetTitle>{n?.title ?? 'Notice'}</SheetTitle>
            {n ? <StatusBadge status={n.status} /> : null}
          </div>
          <SheetDescription>{n ? `${n.category} · ${label(n.audience)}` : ''}</SheetDescription>
        </SheetHeader>
        {n ? (
          <div className="space-y-5 px-5 pb-5">
            <article className="rounded-2xl border border-line bg-paper-2 p-4">
              <div className="mb-1 text-xs text-muted-foreground">
                {formatDate(n.publishOn)} · {n.createdBy}
              </div>
              <h3 className="mb-2 text-base font-semibold">{n.title}</h3>
              <p className="text-sm whitespace-pre-wrap">{n.body}</p>
            </article>
            <KeyValueList
              items={[
                { label: 'Channels', value: <ChannelChips channels={n.channels} /> },
                { label: 'Audience', value: label(n.audience) },
                { label: 'Sent to', value: n.sentTo || '—' },
                { label: 'Read', value: n.sentTo ? `${n.readCount} (${readRate})` : '—' },
                { label: 'Created by', value: n.createdBy },
              ]}
            />
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
