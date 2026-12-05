import { KeyValueList } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAudienceLabel } from '@/features/communication/components/audience-picker';
import type { Survey } from '@/features/communication/types';
import { formatDate, formatPercent } from '@/lib/format';

interface SurveyResultsSheetProps {
  survey?: Survey;
  onClose: () => void;
}

export function SurveyResultsSheet({ survey, onClose }: SurveyResultsSheetProps) {
  const label = useAudienceLabel();
  const sv = survey;
  const rate = sv && sv.sent ? formatPercent((sv.responses / sv.sent) * 100) : '—';

  return (
    <Sheet open={!!sv} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg" data-testid="survey-results-sheet">
        <SheetHeader className="pr-10">
          <div className="flex flex-wrap items-center gap-2">
            <SheetTitle>{sv?.title ?? 'Survey'}</SheetTitle>
            {sv ? <StatusBadge status={sv.status} /> : null}
          </div>
          <SheetDescription>{sv ? label(sv.audience) : ''}</SheetDescription>
        </SheetHeader>
        {sv ? (
          <div className="space-y-5 px-5 pb-5">
            <KeyValueList
              items={[
                { label: 'Sent on', value: sv.sentOn ? formatDate(sv.sentOn) : '—' },
                { label: 'Sent to', value: sv.sent || '—' },
                { label: 'Responses', value: sv.sent ? `${sv.responses} (${rate})` : '—' },
                { label: 'Average rating', value: sv.avgRating ? `${sv.avgRating.toFixed(1)} / 5` : '—' },
              ]}
            />
            <div>
              <div className="mb-2 text-sm font-medium">Questions</div>
              {sv.ratings ? (
                <ul className="flex flex-col gap-3" data-testid="survey-question-ratings">
                  {sv.questions.map((q) => {
                    const rating = sv.ratings?.[q] ?? 0;
                    return (
                      <li key={q}>
                        <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                          <span className="min-w-0 truncate">{q}</span>
                          <span className="shrink-0 font-medium tabular">{rating.toFixed(1)} / 5</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-line">
                          <div className="h-full rounded-full bg-navy" style={{ width: `${(rating / 5) * 100}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground" data-testid="survey-question-list">
                  {sv.questions.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              )}
              {!sv.ratings ? <p className="mt-2 text-xs text-muted-foreground">Per-question ratings appear once responses start coming in.</p> : null}
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
