import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router';

import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { EnquiryDetail } from '@/features/admissions/components/enquiry-detail';
import { useEnquiry } from '@/features/admissions/hooks';

interface EnquiryDetailSheetProps {
  enquiryId?: string;
  onClose: () => void;
}

/** Quick view opened from pipeline cards and list rows; links to the full page for deep-linking. */
export function EnquiryDetailSheet({ enquiryId, onClose }: EnquiryDetailSheetProps) {
  const enquiry = useEnquiry(enquiryId);
  const e = enquiry.data;

  return (
    <Sheet open={!!enquiryId} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl" data-testid="enquiry-sheet">
        <SheetHeader className="pr-10">
          <div className="flex flex-wrap items-center gap-2">
            <SheetTitle>{e?.childName ?? 'Enquiry'}</SheetTitle>
            {e ? <StatusBadge status={e.stage} /> : null}
          </div>
          <SheetDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {e ? <span className="font-mono text-xs">{e.enquiryNo}</span> : 'Loading…'}
            {e ? (
              <Button variant="link" size="sm" className="h-auto p-0" asChild>
                <Link to={`/admissions/${e.id}`} onClick={onClose}>
                  Open full page <ExternalLink />
                </Link>
              </Button>
            ) : null}
          </SheetDescription>
        </SheetHeader>
        <div className="px-5 pb-5">
          {enquiry.isLoading ? <PageSkeleton /> : null}
          {enquiry.isError ? <ErrorState title="Enquiry not found" onRetry={() => enquiry.refetch()} /> : null}
          {e ? <EnquiryDetail enquiry={e} compact /> : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
