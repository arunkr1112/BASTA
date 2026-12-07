import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatDate } from '@/lib/format';

interface ClassCancellationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sectionLabel: string;
  date: string;
  loading?: boolean;
  onConfirm: (reason: string) => void | Promise<void>;
}

/** Dialog for cancelling a whole session; the reason is required before it can be confirmed. */
export function ClassCancellationDialog({ open, onOpenChange, sectionLabel, date, loading, onConfirm }: ClassCancellationDialogProps) {
  const [reason, setReason] = useState('');

  const handleOpenChange = (next: boolean) => {
    if (!next) setReason('');
    onOpenChange(next);
  };

  const trimmed = reason.trim();

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel this session?</DialogTitle>
          <DialogDescription>
            Class {sectionLabel} · {formatDate(date)} will be marked as cancelled instead of taken, and no attendance will be recorded for it. A reason
            is required.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-1.5">
          <Label htmlFor="cancel-reason">Reason</Label>
          <Textarea
            id="cancel-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Teacher on leave, school event, weather closure"
            maxLength={200}
            rows={3}
            data-testid="cancel-reason"
          />
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>
              Back
            </Button>
          </DialogClose>
          <Button
            variant="destructive"
            disabled={!trimmed || loading}
            loading={loading}
            onClick={() => {
              void Promise.resolve(onConfirm(trimmed)).then(() => handleOpenChange(false));
            }}
            data-testid="cancel-confirm"
          >
            Cancel session
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
