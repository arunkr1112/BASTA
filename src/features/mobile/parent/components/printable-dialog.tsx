import { Printer } from 'lucide-react';
import type { ReactNode } from 'react';

import { DemoNotice } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface PrintableDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** Label for the print action, e.g. "Download report card". */
  printLabel?: string;
  testId?: string;
  children: ReactNode;
}

/**
 * A document preview that can be sent to the browser's print dialog.
 * PDF generation is simulated: the user picks "Save as PDF" in the print sheet.
 */
export function PrintableDialog({ open, onOpenChange, title, description, printLabel = 'Print / save as PDF', testId, children }: PrintableDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <div className="rounded-xl border border-line bg-paper-2 p-4 text-sm">{children}</div>
        <DemoNotice>PDF download is simulated. The print sheet opens; choose "Save as PDF" to keep a copy.</DemoNotice>
        <DialogFooter>
          <Button data-testid={testId} onClick={() => window.print()}>
            <Printer /> {printLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
