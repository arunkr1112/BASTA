import { useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTimetable } from '@/features/academics/hooks';
import { DAY_LABELS } from '@/features/academics/types';
import { useStaffLookup } from '@/features/staff/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';

import { ItemRow } from '../components/list-row';
import { TODAY, useStudentContext, weekdayOf } from '../lib';

const DAYS = [1, 2, 3, 4, 5, 6];

export function StudentTimetablePage() {
  const ctx = useStudentContext();
  const timetable = useTimetable(ctx.sectionId);
  const staff = useStaffLookup();
  const [day, setDay] = useState(() => {
    const d = weekdayOf(TODAY);
    return d === 0 ? '1' : String(d);
  });

  return (
    <MobilePage title="Timetable">
      {ctx.isLoading || timetable.isLoading ? (
        <CardSkeleton />
      ) : ctx.isError || timetable.isError ? (
        <ErrorState onRetry={() => void Promise.all([ctx.refetch(), timetable.refetch()])} />
      ) : !ctx.sectionId ? (
        <EmptyState title="No class section linked" />
      ) : (
        <Tabs value={day} onValueChange={setDay}>
          <TabsList className="w-full">
            {DAYS.map((d) => (
              <TabsTrigger key={d} value={String(d)} className="h-9">
                {DAY_LABELS[d]}
              </TabsTrigger>
            ))}
          </TabsList>
          {DAYS.map((d) => {
            const periods = (timetable.data ?? [])
              .filter((s) => s.day === d)
              .sort((a, b) => a.period - b.period);
            return (
              <TabsContent key={d} value={String(d)}>
                <PhoneCard>
                  {periods.length === 0 ? (
                    <EmptyState compact title="No periods this day" />
                  ) : (
                    <div className="divide-y divide-line">
                      {periods.map((s) => {
                        const def = ctx.lookup.periods.find((p) => p.period === s.period);
                        return (
                          <ItemRow
                            key={s.id}
                            leading={
                              <span className="w-14 shrink-0 text-xs leading-tight text-muted-foreground">
                                {def ? (
                                  <>
                                    {def.start}
                                    <br />
                                    {def.end}
                                  </>
                                ) : (
                                  `P${s.period}`
                                )}
                              </span>
                            }
                            title={ctx.lookup.subjectName(s.subjectId)}
                            meta={staff.name(s.teacherId)}
                            trailing={<span className="text-xs font-medium text-muted-foreground">P{s.period}</span>}
                          />
                        );
                      })}
                    </div>
                  )}
                </PhoneCard>
              </TabsContent>
            );
          })}
        </Tabs>
      )}
    </MobilePage>
  );
}
