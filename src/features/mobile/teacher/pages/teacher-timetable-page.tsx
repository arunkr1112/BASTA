import { useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTeacherTimetable } from '@/features/academics/hooks';
import { DAY_LABELS } from '@/features/academics/types';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';

import { TODAY, useTeacherContext, weekdayOf } from '../lib';
import { ItemRow } from '../components/list-row';

const DAYS = [1, 2, 3, 4, 5, 6];

export function TeacherTimetablePage() {
  const { staffId, lookup } = useTeacherContext();
  const timetable = useTeacherTimetable(staffId);
  const [day, setDay] = useState(() => {
    const d = weekdayOf(TODAY);
    return d === 0 ? '1' : String(d);
  });

  return (
    <MobilePage title="My timetable" back>
      {timetable.isLoading ? (
        <CardSkeleton />
      ) : timetable.isError ? (
        <ErrorState onRetry={() => timetable.refetch()} />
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
                        const def = lookup.periods.find((p) => p.period === s.period);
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
                            title={lookup.subjectName(s.subjectId)}
                            meta={`${lookup.sectionLabel(s.sectionId)} · ${lookup.roomName(s.roomId)}`}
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
