import { CalendarClock, Globe, Phone } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { isFollowUpDue, isFollowUpOverdue, sourceVariant } from '@/features/admissions/stages';
import type { Enquiry } from '@/features/admissions/types';
import { formatDateShort } from '@/lib/format';
import { cn } from '@/lib/utils';

interface EnquiryCardProps {
  enquiry: Enquiry;
  onOpen: (enquiry: Enquiry) => void;
}

export function EnquiryCard({ enquiry: e, onOpen }: EnquiryCardProps) {
  const { className } = useAcademicsLookup();
  const overdue = isFollowUpOverdue(e);
  const due = isFollowUpDue(e);

  return (
    <button
      type="button"
      onClick={() => onOpen(e)}
      data-testid={`enquiry-card-${e.id}`}
      className="flex w-full flex-col gap-2 rounded-xl border border-line bg-card p-3 text-left shadow-[0_1px_2px_rgba(18,22,58,0.04)] transition-colors outline-none hover:border-line-2 hover:bg-paper-2/60 focus-visible:ring-2 focus-visible:ring-ring/30"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{e.childName}</div>
          <div className="text-xs text-muted-foreground">
            {className(e.classId)} · {e.enquiryNo}
          </div>
        </div>
        {e.onlineApplication ? <Globe className="size-4 shrink-0 text-teal-ink" aria-label="Online application" /> : null}
      </div>
      <div className="text-xs">
        <div className="truncate">{e.parentName}</div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <Phone className="size-3" aria-hidden /> {e.mobile}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={sourceVariant[e.source]}>{e.source}</Badge>
        {e.followUpOn && !['Admitted', 'Lost'].includes(e.stage) ? (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium',
              overdue ? 'bg-red-soft text-destructive' : due ? 'bg-amber-soft text-amber-ink' : 'bg-paper-2 text-muted-foreground',
            )}
            title={overdue ? 'Follow-up overdue' : due ? 'Follow-up due today' : 'Next follow-up'}
          >
            <CalendarClock className="size-3" aria-hidden />
            {formatDateShort(e.followUpOn)}
          </span>
        ) : null}
        {e.testScore !== undefined ? <span className="text-[11px] text-muted-foreground">Test {e.testScore}</span> : null}
      </div>
    </button>
  );
}
