import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface ReasonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: (reason: string) => Promise<unknown> | void;
}

/** Confirm dialog that requires a free-text reason (cancellations, refunds). */
export function ReasonDialog({ open, onOpenChange, title, description, confirmLabel, destructive, loading, onConfirm }: ReasonDialogProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();
  const close = (o: boolean) => {
    if (!o) {
      setReason('');
      setError(undefined);
    }
    onOpenChange(o);
  };
  const submit = async () => {
    if (reason.trim().length < 3) {
      setError('Enter a short reason (at least 3 characters)');
      return;
    }
    try {
      await onConfirm(reason.trim());
      close(false);
    } catch {
      // The mutation already surfaced the error as a toast; keep the dialog open.
    }
  };
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <div className="grid gap-1.5">
          <Label htmlFor="reason-text">Reason</Label>
          <Textarea id="reason-text" value={reason} onChange={(e) => { setReason(e.target.value); setError(undefined); }} placeholder="Why is this being done?" aria-invalid={!!error} data-testid="reason-input" />
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)} disabled={loading}>Cancel</Button>
          <Button variant={destructive ? 'destructive' : 'default'} onClick={submit} loading={loading} data-testid="reason-confirm">
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
