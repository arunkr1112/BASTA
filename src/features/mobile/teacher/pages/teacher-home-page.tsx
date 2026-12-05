import { BookOpen, CalendarPlus, CheckSquare, ClipboardList, Megaphone, Repeat, Users } from 'lucide-react';
import { Link } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { useHomework, useTeacherTimetable } from '@/features/academics/hooks';
import { useSectionSummaries } from '@/features/attendance/hooks';
import { useNotices } from '@/features/communication/hooks';
import { useEntryStatus, useExams } from '@/features/exams/hooks';
import { useStaffLookup, useSubstitutions } from '@/features/staff/hooks';
import { useStudents } from '@/features/students/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDate, formatDateShort } from '@/lib/format';

import { ItemRow } from '../components/list-row';
import { TODAY, greetingFor, useTeacherContext, weekdayOf } from '../lib';

export function TeacherHomePage() {
  const { user, staffId, lookup, classSection, myMappings } = useTeacherContext();
  const today = weekdayOf(TODAY);

  const timetable = useTeacherTimetable(staffId);
  const summaries = useSectionSummaries(TODAY);
  const substitutions = useSubstitutions(TODAY);
  const staff = useStaffLookup();
  const homework = useHomework(staffId ? { teacherId: staffId } : undefined);
  const exams = useExams();
  const notices = useNotices({ status: 'Published' });
  const roster = useStudents(classSection ? { sectionId: classSection.id, status: 'Active' } : undefined);

  const entryExam = (exams.data ?? []).find((e) => e.status === 'Marks entry');
  const entryStatus = useEntryStatus(entryExam?.id);

  const todaysPeriods = (timetable.data ?? [])
    .filter((s) => s.day === today)
    .sort((a, b) => a.period - b.period);
  const mySubs = (substitutions.data ?? []).filter((s) => s.substitution.substituteStaffId === staffId);
  const classSummary = classSection ? summaries.data?.find((s) => s.sectionId === classSection.id) : undefined;

  const toCheck = (homework.data ?? []).reduce(
    (n, h) => n + h.submissions.filter((s) => s.status === 'Submitted' || s.status === 'Late').length,
    0,
  );
  const marksPending = (entryStatus.data ?? []).filter(
    (st) =>
      !st.locked &&
      st.entered < st.total &&
      myMappings.some((m) => m.sectionId === st.sectionId && m.subjectId === st.subjectId),
  );
  const latestNotices = [...(notices.data ?? [])]
    .sort((a, b) => b.publishOn.localeCompare(a.publishOn))
    .slice(0, 3);
  const periodDef = (p: number) => lookup.periods.find((d) => d.period === p);

  return (
    <MobilePage title={`${greetingFor()}, ${user?.name.split(' ')[0] ?? 'Teacher'}`} subtitle={formatDate(TODAY)}>
      <PhoneCard
        title="My class"
        action={classSection ? <StatusBadge status={classSummary?.marked ? 'Marked' : 'Pending'} /> : undefined}
      >
        {classSection ? (
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-navy/10 text-navy">
              <Users className="size-5" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold">Class {lookup.sectionLabel(classSection.id)}</div>
              <div className="text-xs text-muted-foreground">
                {roster.data?.length ?? '—'} students
                {classSummary?.marked ? ` · ${classSummary.present} present, ${classSummary.absent} absent` : ' · attendance not marked today'}
              </div>
            </div>
            <Button size="sm" variant={classSummary?.marked ? 'outline' : 'accent'} asChild>
              <Link to={`/teacher/attendance?section=${classSection.id}`} data-testid="home-mark-attendance">
                {classSummary?.marked ? 'View' : 'Mark'}
              </Link>
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">You are not a class teacher this year.</p>
        )}
      </PhoneCard>

      <PhoneCard
        title="Today's periods"
        action={<span className="text-xs text-muted-foreground">{todaysPeriods.length} periods</span>}
      >
        {today === 0 ? (
          <p className="text-sm text-muted-foreground">Sunday — no classes.</p>
        ) : todaysPeriods.length === 0 ? (
          <EmptyState compact title="No periods today" />
        ) : (
          <div className="divide-y divide-line">
            {todaysPeriods.map((s) => {
              const def = periodDef(s.period);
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

      {mySubs.length ? (
        <PhoneCard title="Substitutions today">
          <div className="divide-y divide-line">
            {mySubs.map(({ substitution: s }) => (
              <ItemRow
                key={s.id}
                leading={<Repeat className="size-4 text-amber-ink" aria-hidden />}
                title={`${lookup.subjectName(s.subjectId)} · ${lookup.sectionLabel(s.sectionId)}`}
                meta={`Period ${s.period} · covering ${staff.name(s.absentStaffId)}`}
                trailing={<StatusBadge status={s.notified ? 'Notified' : 'Pending'} />}
              />
            ))}
          </div>
        </PhoneCard>
      ) : null}

      <PhoneCard title="Pending tasks">
        <div className="divide-y divide-line">
          <ItemRow
            to="/teacher/homework"
            leading={<BookOpen className="size-4 text-navy" aria-hidden />}
            title="Homework to check"
            meta={toCheck ? `${toCheck} submissions waiting` : 'All caught up'}
            trailing={toCheck ? <span className="rounded-full bg-amber-soft px-2 py-0.5 text-xs font-semibold text-amber-ink">{toCheck}</span> : undefined}
          />
          <ItemRow
            to="/teacher/marks"
            leading={<ClipboardList className="size-4 text-navy" aria-hidden />}
            title={entryExam ? `${entryExam.name} marks entry` : 'Marks entry'}
            meta={
              entryExam
                ? marksPending.length
                  ? `${marksPending.length} subject${marksPending.length > 1 ? 's' : ''} pending`
                  : 'All entered'
                : 'No exam open for entry'
            }
            trailing={marksPending.length ? <span className="rounded-full bg-amber-soft px-2 py-0.5 text-xs font-semibold text-amber-ink">{marksPending.length}</span> : undefined}
          />
        </div>
      </PhoneCard>

      <PhoneCard
        title="Notices"
        action={
          <Link to="/teacher/notices" className="text-xs font-medium text-teal-ink">
            See all
          </Link>
        }
      >
        {latestNotices.length === 0 ? (
          <EmptyState compact title="No notices yet" />
        ) : (
          <div className="divide-y divide-line">
            {latestNotices.map((n) => (
              <ItemRow
                key={n.id}
                to={`/teacher/notices?id=${n.id}`}
                leading={<Megaphone className="size-4 text-navy" aria-hidden />}
                title={n.title}
                meta={`${n.category} · ${formatDateShort(n.publishOn)}`}
              />
            ))}
          </div>
        )}
      </PhoneCard>

      <div className="grid grid-cols-3 gap-2">
        <Button variant="outline" className="h-auto flex-col gap-1 py-3" asChild>
          <Link to="/teacher/leave?apply=1">
            <CalendarPlus /> <span className="text-xs">Apply leave</span>
          </Link>
        </Button>
        <Button variant="outline" className="h-auto flex-col gap-1 py-3" asChild>
          <Link to="/teacher/homework?tab=assign">
            <CheckSquare /> <span className="text-xs">Assign HW</span>
          </Link>
        </Button>
        <Button variant="outline" className="h-auto flex-col gap-1 py-3" asChild>
          <Link to="/teacher/notices">
            <Megaphone /> <span className="text-xs">Notices</span>
          </Link>
        </Button>
      </div>
    </MobilePage>
  );
}
