import { Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton, TableSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { TimetableClashPanel } from '@/features/academics/components/timetable-clash-panel';
import { TimetableGrid } from '@/features/academics/components/timetable-grid';
import { TimetableSlotDialog, type SlotTarget } from '@/features/academics/components/timetable-slot-dialog';
import { subjectClass } from '@/features/academics/content-utils';
import { useAcademics, useAcademicsLookup, useTeacherTimetable, useTimetable, useTimetableClashes } from '@/features/academics/hooks';
import { SectionPicker } from '@/features/shared/components/class-section-select';
import { useStaffLookup } from '@/features/staff/hooks';

/** Print only the timetable grid; everything else on the page is hidden. */
const PRINT_STYLES = `@media print {
  body * { visibility: hidden; }
  #timetable-print, #timetable-print * { visibility: visible; }
  #timetable-print { position: absolute; inset: 0 auto auto 0; width: 100%; padding: 16px; }
}`;

export function TimetablePage() {
  const perms = usePermissions();
  const canEdit = perms.has('academics:timetable');
  const academics = useAcademics();
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();
  const [params, setParams] = useSearchParams();
  const [teacherView, setTeacherView] = useState(false);
  const [teacherId, setTeacherId] = useState<string>();
  const [target, setTarget] = useState<SlotTarget | null>(null);

  const firstSectionId = lookup.sections[0]?.id;
  const paramSection = params.get('section') ?? undefined;
  const sectionId = paramSection && lookup.sections.some((s) => s.id === paramSection) ? paramSection : firstSectionId;
  const setSectionId = (id?: string) => {
    const next = new URLSearchParams(params);
    if (id) next.set('section', id);
    else next.delete('section');
    setParams(next, { replace: true });
  };

  const sectionSlots = useTimetable(sectionId);
  const teacherSlots = useTeacherTimetable(teacherView ? teacherId : undefined);
  const clashes = useTimetableClashes();

  const slotsQuery = teacherView ? teacherSlots : sectionSlots;
  const slots = useMemo(() => (teacherView ? (teacherId ? teacherSlots.data ?? [] : []) : sectionSlots.data ?? []), [teacherView, teacherId, teacherSlots.data, sectionSlots.data]);

  const colourIndex = useMemo(() => {
    const idx = new Map(lookup.subjects.map((s, i) => [s.id, i]));
    return (id: string) => idx.get(id) ?? 0;
  }, [lookup.subjects]);

  const clashingSlotIds = useMemo(() => {
    const keys = new Set((clashes.data ?? []).map((c) => `${c.teacherId}|${c.day}|${c.period}`));
    return new Set(slots.filter((s) => keys.has(`${s.teacherId}|${s.day}|${s.period}`)).map((s) => s.id));
  }, [clashes.data, slots]);

  const legend = useMemo(() => {
    const used = new Set(slots.map((s) => s.subjectId));
    return lookup.subjects.filter((s) => used.has(s.id));
  }, [slots, lookup.subjects]);

  const title = teacherView
    ? teacherId
      ? `${staff.name(teacherId)} · weekly timetable`
      : 'Pick a teacher'
    : sectionId
      ? `Class ${lookup.sectionLabel(sectionId)} · weekly timetable`
      : 'Pick a section';

  if (academics.isError) return <ErrorState onRetry={() => academics.refetch()} />;
  if (academics.isLoading && !academics.data) return <PageSkeleton />;

  return (
    <>
      <style>{PRINT_STYLES}</style>
      <PageHeader
        eyebrow="Academics"
        title="Timetable"
        description="Weekly period grid per section or per teacher. Click a cell to assign a subject; teacher clashes are blocked on save."
        actions={
          <Button variant="outline" onClick={() => window.print()} disabled={slots.length === 0} data-testid="timetable-print">
            <Printer /> Print
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap items-end gap-4 print:hidden">
        {teacherView ? (
          <div className="grid gap-1.5">
            <Label htmlFor="timetable-teacher">Teacher</Label>
            <Select value={teacherId ?? ''} onValueChange={setTeacherId}>
              <SelectTrigger id="timetable-teacher" className="w-[240px]" aria-label="Teacher">
                <SelectValue placeholder="Select teacher" />
              </SelectTrigger>
              <SelectContent>
                {staff.teachers.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name} · {t.designation}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="grid gap-1.5">
            <Label>Section</Label>
            <SectionPicker sectionId={sectionId} onChange={setSectionId} />
          </div>
        )}
        <div className="flex h-10 items-center gap-2">
          <Switch id="teacher-view" checked={teacherView} onCheckedChange={setTeacherView} data-testid="teacher-view-toggle" />
          <Label htmlFor="teacher-view">Teacher view</Label>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-4">
        <Section title={title} description={`${slots.length} periods scheduled this week.`} className="xl:col-span-3" id="timetable-print">
          {slotsQuery.isError ? (
            <ErrorState onRetry={() => slotsQuery.refetch()} />
          ) : slotsQuery.isLoading ? (
            <TableSkeleton rows={8} cols={7} />
          ) : teacherView && !teacherId ? (
            <EmptyState compact title="Choose a teacher" description="Their periods across all sections will appear here." />
          ) : !teacherView && !sectionId ? (
            <EmptyState compact title="No sections yet" description="Create classes and sections first." />
          ) : (
            <>
              <TimetableGrid
                periods={lookup.periods}
                slots={slots}
                mode={teacherView ? 'teacher' : 'section'}
                clashingSlotIds={clashingSlotIds}
                canEdit={canEdit}
                colourIndex={colourIndex}
                onCellClick={sectionId ? (day, period, slot) => setTarget({ sectionId, day, period, slot }) : undefined}
              />
              {legend.length ? (
                <ul className="mt-4 flex flex-wrap gap-2" aria-label="Subject colours">
                  {legend.map((s) => (
                    <li key={s.id} className={`rounded-md px-2 py-0.5 text-xs font-medium ${subjectClass(colourIndex(s.id))}`}>
                      {s.name}
                    </li>
                  ))}
                </ul>
              ) : null}
              {!canEdit && !teacherView ? <p className="mt-3 text-xs text-muted-foreground">You can view this timetable; editing needs the timetable permission.</p> : null}
            </>
          )}
        </Section>

        <div className="xl:col-span-1">
          <TimetableClashPanel
            periods={lookup.periods}
            onOpenSection={(id) => {
              setTeacherView(false);
              setSectionId(id);
            }}
          />
        </div>
      </div>

      <TimetableSlotDialog target={target} onClose={() => setTarget(null)} />
    </>
  );
}
