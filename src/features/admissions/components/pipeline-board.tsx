import { useMemo } from 'react';

import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-state';
import { EnquiryCard } from '@/features/admissions/components/enquiry-card';
import { PIPELINE_STAGES } from '@/features/admissions/stages';
import type { Enquiry, EnquiryStage } from '@/features/admissions/types';

interface PipelineBoardProps {
  enquiries: Enquiry[];
  loading?: boolean;
  onOpen: (enquiry: Enquiry) => void;
}

export function PipelineBoard({ enquiries, loading, onOpen }: PipelineBoardProps) {
  const byStage = useMemo(() => {
    const map = new Map<EnquiryStage, Enquiry[]>();
    for (const s of PIPELINE_STAGES) map.set(s, []);
    for (const e of enquiries) map.get(e.stage)?.push(e);
    // Follow-ups that are due float to the top of each column.
    for (const list of map.values()) list.sort((a, b) => (a.followUpOn ?? '9999').localeCompare(b.followUpOn ?? '9999'));
    return map;
  }, [enquiries]);

  if (loading) return <TableSkeleton rows={4} cols={6} />;
  if (!enquiries.length) return <EmptyState title="No enquiries yet" description="Create the first enquiry to start the pipeline." compact />;

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0" data-testid="pipeline-board">
      <div className="flex min-w-max gap-3">
        {PIPELINE_STAGES.map((stage) => {
          const list = byStage.get(stage) ?? [];
          return (
            <section key={stage} className="flex w-[260px] shrink-0 flex-col rounded-2xl border border-line bg-paper-2/50" aria-label={`${stage} column`}>
              <header className="flex items-center justify-between px-3 py-2.5">
                <h3 className="text-sm font-semibold">{stage}</h3>
                <span className="rounded-full bg-card px-2 py-0.5 text-xs font-medium tabular text-muted-foreground">{list.length}</span>
              </header>
              <div className="flex flex-col gap-2 px-2 pb-2">
                {list.length ? (
                  list.map((e) => <EnquiryCard key={e.id} enquiry={e} onOpen={onOpen} />)
                ) : (
                  <div className="rounded-xl border border-dashed border-line-2 px-3 py-6 text-center text-xs text-muted-foreground">Nothing here</div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
