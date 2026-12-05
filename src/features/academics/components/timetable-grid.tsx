import { Plus } from 'lucide-react';

import { shortName, subjectClass } from '@/features/academics/content-utils';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { DAY_LABELS, type PeriodDef, type TimetableSlot } from '@/features/academics/types';
import { useStaffLookup } from '@/features/staff/hooks';
import { cn } from '@/lib/utils';

export const WORKING_DAYS = [1, 2, 3, 4, 5, 6] as const;

interface TimetableGridProps {
  periods: PeriodDef[];
  slots: TimetableSlot[];
  /** Section view shows the teacher per cell; teacher view shows the section instead. */
  mode: 'section' | 'teacher';
  /** Ids of slots that currently clash with another section. */
  clashingSlotIds?: Set<string>;
  canEdit?: boolean;
  onCellClick?: (day: number, period: PeriodDef, slot?: TimetableSlot) => void;
  /** Stable subject → colour index. */
  colourIndex: (subjectId: string) => number;
}

export function TimetableGrid({ periods, slots, mode, clashingSlotIds, canEdit, onCellClick, colourIndex }: TimetableGridProps) {
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();
  const byKey = new Map(slots.map((s) => [`${s.day}-${s.period}`, s]));
  const editable = mode === 'section' && !!canEdit && !!onCellClick;

  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table className="w-full min-w-[760px] border-separate border-spacing-1 text-xs" data-testid="timetable-grid">
        <thead>
          <tr>
            <th scope="col" className="w-24 rounded-md bg-paper-2 px-2 py-2 text-left font-semibold text-muted-foreground">
              Period
            </th>
            {WORKING_DAYS.map((d) => (
              <th key={d} scope="col" className="rounded-md bg-paper-2 px-2 py-2 text-center font-semibold text-muted-foreground">
                {DAY_LABELS[d]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {periods.map((p) =>
            p.isBreak ? (
              <tr key={p.period}>
                <th scope="row" className="rounded-md bg-paper-2/60 px-2 py-1 text-left font-medium text-muted-foreground">
                  {p.label}
                  <div className="font-normal tabular">{p.start}–{p.end}</div>
                </th>
                <td colSpan={WORKING_DAYS.length} className="rounded-md border border-dashed border-line-2 px-2 py-1 text-center text-muted-foreground">
                  Break
                </td>
              </tr>
            ) : (
              <tr key={p.period}>
                <th scope="row" className="rounded-md bg-paper-2/60 px-2 py-2 text-left align-top font-medium">
                  {p.label}
                  <div className="font-normal text-muted-foreground tabular">{p.start}–{p.end}</div>
                </th>
                {WORKING_DAYS.map((d) => {
                  const slot = byKey.get(`${d}-${p.period}`);
                  const clash = slot ? clashingSlotIds?.has(slot.id) : false;
                  const body = slot ? (
                    <>
                      <div className="truncate font-semibold">{lookup.subjectName(slot.subjectId)}</div>
                      <div className="truncate">{mode === 'section' ? shortName(staff.name(slot.teacherId)) : `Class ${lookup.sectionLabel(slot.sectionId)}`}</div>
                      <div className="truncate opacity-80">{slot.roomId ? lookup.roomName(slot.roomId) : lookup.roomName(lookup.sections.find((s) => s.id === slot.sectionId)?.roomId)}</div>
                    </>
                  ) : editable ? (
                    <span className="flex h-full items-center justify-center text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      <Plus className="size-4" aria-hidden />
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  );
                  const cellClass = cn(
                    'block h-full min-h-14 w-full rounded-md px-2 py-1.5 text-left leading-tight',
                    slot ? subjectClass(colourIndex(slot.subjectId)) : 'border border-dashed border-line-2 bg-card',
                    clash && 'ring-2 ring-destructive',
                  );
                  return (
                    <td key={d} className="p-0 align-top">
                      {editable ? (
                        <button
                          type="button"
                          className={cn(cellClass, 'group cursor-pointer transition-shadow outline-none hover:ring-2 hover:ring-navy/30 focus-visible:ring-2 focus-visible:ring-ring/40')}
                          onClick={() => onCellClick(d, p, slot)}
                          aria-label={`${DAY_LABELS[d]} ${p.label}: ${slot ? lookup.subjectName(slot.subjectId) : 'free'}${clash ? ', teacher clash' : ''}`}
                          data-testid={`slot-${d}-${p.period}`}
                        >
                          {body}
                        </button>
                      ) : (
                        <div className={cellClass} aria-label={clash ? 'Teacher clash' : undefined}>
                          {body}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}
