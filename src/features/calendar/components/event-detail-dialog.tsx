import { Trash2 } from 'lucide-react';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useRemoveBlock } from '@/features/calendar/hooks';
import { colorsFor, EVENT_TYPE_LABELS, STATUS_LABELS, type CalendarEvent } from '@/features/calendar/types';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

interface EventDetailDialogProps {
  event: CalendarEvent | null;
  onClose: () => void;
  personName?: string;
}

/** Shows the full detail of a clicked calendar event; offers removal for user-created blocks. */
export function EventDetailDialog({ event, onClose, personName }: EventDetailDialogProps) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  const removeBlock = useRemoveBlock();

  if (!event) return null;
  const colors = colorsFor(event);

  return (
    <>
      <Dialog open={!!event} onOpenChange={(o) => (o ? undefined : onClose())}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className={cn('size-2.5 shrink-0 rounded-full', colors.dot)} aria-hidden />
              {event.title}
            </DialogTitle>
            <DialogDescription>
              {formatDate(event.date)} · {event.start}–{event.end}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap gap-2">
              <span className={cn('inline-flex rounded px-1.5 py-0.5 text-xs font-medium', colors.bg, colors.text)}>{EVENT_TYPE_LABELS[event.type]}</span>
              {event.status ? (
                <span className={cn('inline-flex rounded px-1.5 py-0.5 text-xs font-medium', colors.bg, colors.text)}>{STATUS_LABELS[event.status]}</span>
              ) : null}
            </div>
            {event.subject ? (
              <div>
                <span className="text-muted-foreground">Subject: </span>
                {event.subject}
              </div>
            ) : null}
            {personName ? (
              <div>
                <span className="text-muted-foreground">For: </span>
                {personName}
              </div>
            ) : null}
            {event.details ? <p className="text-muted-foreground">{event.details}</p> : null}
          </div>

          <DialogFooter className="sm:justify-between">
            <div>
              {event.blockId ? (
                <Button type="button" variant="ghost" className="text-destructive" onClick={() => setConfirmRemove(true)} disabled={removeBlock.isPending}>
                  <Trash2 /> Remove
                </Button>
              ) : null}
            </div>
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {event.blockId ? (
        <ConfirmDialog
          open={confirmRemove}
          onOpenChange={setConfirmRemove}
          title={`Remove "${event.title}"?`}
          description="This block is removed from the calendar for everyone it was shared with. This cannot be undone."
          confirmLabel="Remove"
          destructive
          loading={removeBlock.isPending}
          onConfirm={async () => {
            await removeBlock.mutateAsync(event.blockId!);
            onClose();
          }}
        />
      ) : null}
    </>
  );
}
