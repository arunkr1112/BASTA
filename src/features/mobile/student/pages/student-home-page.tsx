import { BookOpen, Clock, Library, Megaphone, Video } from 'lucide-react';
import { Link } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useHomework, useOnlineClasses, useTimetable } from '@/features/academics/hooks';
import { useStudentAttendanceSummary } from '@/features/attendance/hooks';
import { useNotices } from '@/features/communication/hooks';
import { useExams, useStudentResults } from '@/features/exams/hooks';
import { useLibraryMembers, useLoans } from '@/features/library/hooks';
import { useStaffLookup } from '@/features/staff/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDate, formatDateShort, formatTime, initials } from '@/lib/format';

import { TODAY, greetingFor, useStudentContext, weekdayOf } from '../lib';

export function StudentHomePage() {
  const ctx = useStudentContext();

  if (ctx.isLoading) return <MobilePage title="Home"><PageSkeleton /></MobilePage>;
  if (ctx.isError) return <MobilePage title="Home"><ErrorState onRetry={ctx.refetch} /></MobilePage>;
  if (!ctx.student) return <MobilePage title="Home"><EmptyState title="No student record linked to this account" /></MobilePage>;

  return (
    <MobilePage title={`${greetingFor()}, ${ctx.student.name.split(' ')[0]}`} subtitle={formatDate(TODAY)}>
      <HomeBody studentId={ctx.student.id} name={ctx.student.name} sectionId={ctx.student.sectionId} classId={ctx.student.classId} lookup={ctx.lookup} />
    </MobilePage>
  );
}

function HomeBody({
  studentId,
  name,
  sectionId,
  classId,
  lookup,
}: {
  studentId: string;
  name: string;
  sectionId: string;
  classId: string;
  lookup: ReturnType<typeof useStudentContext>['lookup'];
}) {
  const staff = useStaffLookup();
  const timetable = useTimetable(sectionId);
  const homework = useHomework({ studentId });
  const attendance = useStudentAttendanceSummary(studentId);
  const exams = useExams();
  const results = useStudentResults(studentId);
  const notices = useNotices({ status: 'Published' });
  const online = useOnlineClasses();
  const libraryMembers = useLibraryMembers();
  const myMemberId = libraryMembers.data?.find((m) => m.personId === studentId && m.type === 'Student')?.id;
  const loans = useLoans({ memberId: myMemberId ?? '__none__', status: 'Issued' });

  const today = weekdayOf(TODAY);
  const periodsToday = (timetable.data ?? [])
    .filter((s) => s.day === today)
    .map((s) => ({ slot: s, def: lookup.periods.find((p) => p.period === s.period) }))
    .filter((x) => !!x.def && !x.def.isBreak)
    .sort((a, b) => a.slot.period - b.slot.period);

  const pendingHomework = (homework.data ?? []).filter((h) => h.submissions.some((s) => s.studentId === studentId && s.status === 'Pending'));

  const examById = new Map((exams.data ?? []).map((e) => [e.id, e]));
  const lastResult = [...(results.data ?? [])]
    .filter((r) => examById.get(r.examId)?.status === 'Published')
    .sort((a, b) => (examById.get(b.examId)?.startDate ?? '').localeCompare(examById.get(a.examId)?.startDate ?? ''))[0];

  const myNotices = (notices.data ?? [])
    .filter((n) => n.audience === 'All' || n.audience === 'Students' || n.audience === `class:${classId}` || n.audience === `section:${sectionId}`)
    .sort((a, b) => b.publishOn.localeCompare(a.publishOn))
    .slice(0, 3);

  const todaysOnline = (online.data ?? []).filter((c) => c.sectionId === sectionId && c.date === TODAY && c.status !== 'Cancelled');

  return (
    <>
      <PhoneCard className="bg-navy text-white">
        <div className="flex items-center gap-3">
          <Avatar className="size-12 border-2 border-white/30">
            <AvatarFallback className="bg-white/15 text-white">{initials(name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-lg font-semibold">Class {lookup.sectionLabel(sectionId)}</div>
            <div className="text-xs text-white/70">Today · {today === 0 ? 'Sunday' : `${periodsToday.length} periods`}</div>
          </div>
        </div>
      </PhoneCard>

      <PhoneCard
        title="Attendance"
        action={
          <Link to="/student/more/attendance" className="text-xs font-medium text-teal-ink">
            Details
          </Link>
        }
      >
        <div className="flex items-end justify-between">
          <div className="font-display text-3xl font-semibold text-teal-ink">{attendance.data ? `${attendance.data.percent}%` : '—'}</div>
          <div className="text-right text-xs text-muted-foreground">
            {attendance.data ? `${attendance.data.present} of ${attendance.data.workingDays} working days` : ''}
          </div>
        </div>
      </PhoneCard>

      <PhoneCard title="Today's classes" action={<span className="text-xs text-muted-foreground">{today === 0 ? 'Sunday' : `${periodsToday.length} periods`}</span>}>
        {today === 0 ? (
          <p className="text-sm text-muted-foreground">No classes today.</p>
        ) : periodsToday.length === 0 ? (
          <EmptyState compact icon={Clock} title="No classes today" />
        ) : (
          <ul className="divide-y divide-line">
            {periodsToday.map(({ slot, def }) => (
              <li key={slot.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-14 shrink-0 text-xs text-muted-foreground tabular">{def?.start}</span>
                <span className="flex-1 font-medium">{lookup.subjectName(slot.subjectId)}</span>
                <span className="truncate text-xs text-muted-foreground">{staff.name(slot.teacherId)}</span>
              </li>
            ))}
          </ul>
        )}
      </PhoneCard>

      <PhoneCard
        title="Homework due"
        action={<Badge variant={pendingHomework.length ? 'warning' : 'success'}>{pendingHomework.length ? `${pendingHomework.length} pending` : 'All done'}</Badge>}
      >
        {pendingHomework.length ? (
          <div className="flex items-start gap-3 text-sm">
            <BookOpen className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <div className="min-w-0">
              <div className="font-medium">{pendingHomework[0]!.title}</div>
              <div className="text-xs text-muted-foreground">
                {lookup.subjectName(pendingHomework[0]!.subjectId)} · due {formatDateShort(pendingHomework[0]!.dueDate)}
                {pendingHomework.length > 1 ? ` · +${pendingHomework.length - 1} more` : ''}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Nothing pending. Great going.</p>
        )}
      </PhoneCard>

      {lastResult ? (
        <PhoneCard
          title="Last result"
          action={
            <Link to="/student/results" className="text-xs font-medium text-teal-ink">
              See all
            </Link>
          }
        >
          <div className="flex items-center justify-between text-sm">
            <div>
              <div className="font-medium">{examById.get(lastResult.examId)?.name}</div>
              <div className="text-xs text-muted-foreground">
                {lastResult.total}/{lastResult.maxTotal} · Rank {lastResult.rank}
              </div>
            </div>
            <StatusBadge status={lastResult.passed ? 'Passed' : 'Failed'} />
          </div>
        </PhoneCard>
      ) : null}

      {todaysOnline.length ? (
        <PhoneCard title="Online class today">
          <ul className="divide-y divide-line">
            {todaysOnline.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <div className="min-w-0">
                  <div className="font-medium">{lookup.subjectName(c.subjectId)}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatTime(`${c.date}T${c.time}`)} · {c.platform}
                  </div>
                </div>
                <a href={c.link || '#'} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs font-medium text-teal-ink">
                  <Video className="size-3.5" aria-hidden /> Join
                </a>
              </li>
            ))}
          </ul>
        </PhoneCard>
      ) : null}

      {loans.data?.length ? (
        <PhoneCard title="Library books with you">
          <ul className="divide-y divide-line">
            {loans.data.map((l) => (
              <li key={l.id} className="flex items-center gap-3 py-2 text-sm">
                <Library className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="flex-1 font-medium">{l.bookId}</span>
                <span className="text-xs text-muted-foreground">Due {formatDateShort(l.dueOn)}</span>
              </li>
            ))}
          </ul>
        </PhoneCard>
      ) : null}

      <PhoneCard
        title="Notices"
        action={
          <Link to="/student/more/notices" className="text-xs font-medium text-teal-ink">
            See all
          </Link>
        }
      >
        {myNotices.length === 0 ? (
          <EmptyState compact title="No notices yet" />
        ) : (
          <ul className="divide-y divide-line">
            {myNotices.map((n) => (
              <li key={n.id}>
                <Link to={`/student/more/notices?id=${n.id}`} className="flex items-start gap-3 py-2.5 text-sm">
                  <Megaphone className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{n.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {n.category} · {formatDateShort(n.publishOn)}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PhoneCard>
    </>
  );
}
