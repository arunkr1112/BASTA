import { Bell, BookOpen, Bus, CalendarDays, CalendarPlus, Clock, Coins, MessageSquarePlus, Users } from 'lucide-react';
import { Link } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { DemoNotice } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PhoneCard } from '@/layouts/mobile-page';
import { useAcademicsLookup, useCalendar, useHomework, useTimetable } from '@/features/academics/hooks';
import { useStudentAttendance } from '@/features/attendance/hooks';
import { useNotices } from '@/features/communication/hooks';
import { useLedger } from '@/features/fees/hooks';
import { ParentPage } from '@/features/mobile/parent/components/parent-page';
import { demoClock, demoWeekday, eventForParent, isDueLine, noticeForChild, outstanding } from '@/features/mobile/parent/utils';
import { useStaffLookup } from '@/features/staff/hooks';
import { useAllocations, useLivePositions, useTransportLookup } from '@/features/transport/hooks';
import { formatDate, formatDateShort, formatINR, initials } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { useSession } from '@/store/session';

export function ParentHomePage() {
  const user = useSession((s) => s.user);
  return (
    <ParentPage title={`Namaste, ${user?.name.split(' ')[0] ?? 'Parent'}`} subtitle={formatDate(DEMO_TODAY_ISO)}>
      {(ctx) => <HomeBody childId={ctx.child.id} name={ctx.child.name} rollNo={ctx.child.rollNo} classLabel={ctx.classLabel} classTeacher={ctx.classTeacherName} sectionId={ctx.child.sectionId} classId={ctx.child.classId} />}
    </ParentPage>
  );
}

interface HomeBodyProps {
  childId: string;
  name: string;
  rollNo: number;
  classLabel: string;
  classTeacher: string;
  sectionId: string;
  classId: string;
}

function HomeBody({ childId, name, rollNo, classLabel, classTeacher, sectionId, classId }: HomeBodyProps) {
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();
  const transport = useTransportLookup();
  const attendance = useStudentAttendance(childId);
  const timetable = useTimetable(sectionId);
  const homework = useHomework({ studentId: childId });
  const ledger = useLedger(childId);
  const allocations = useAllocations({ studentId: childId, status: 'Active' });
  const live = useLivePositions(DEMO_TODAY_ISO);
  const notices = useNotices({ status: 'Published' });
  const calendar = useCalendar();

  const today = attendance.data?.find((r) => r.date === DEMO_TODAY_ISO);

  const weekday = demoWeekday();
  const clock = demoClock();
  const periodsToday = (timetable.data ?? [])
    .filter((s) => s.sectionId === sectionId && s.day === weekday)
    .map((s) => ({ slot: s, def: lookup.periods.find((p) => p.period === s.period) }))
    .filter((x) => !!x.def && !x.def.isBreak)
    .sort((a, b) => a.slot.period - b.slot.period);
  const upcomingPeriods = periodsToday.filter((x) => (x.def?.end ?? '') >= clock);
  const nextPeriods = (upcomingPeriods.length ? upcomingPeriods : periodsToday).slice(0, 3);

  const pendingHomework = (homework.data ?? []).filter((h) => h.submissions.some((s) => s.studentId === childId && s.status === 'Pending'));
  const dueLines = (ledger.data ?? []).filter(isDueLine);
  const totalDue = dueLines.reduce((a, e) => a + outstanding(e), 0);

  const allocation = allocations.data?.[0];
  const bus = allocation ? live.data?.find((p) => p.routeId === allocation.routeId) : undefined;
  const stop = allocation ? transport.stops.find((s) => s.id === allocation.stopId) : undefined;

  const myNotices = (notices.data ?? []).filter((n) => noticeForChild(n, classId, sectionId)).slice(0, 3);
  const events = (calendar.data ?? []).filter((e) => e.endDate >= DEMO_TODAY_ISO && eventForParent(e)).slice(0, 2);

  return (
    <>
      <PhoneCard className="bg-navy text-white">
        <div className="flex items-center gap-3">
          <Avatar className="size-12 border-2 border-white/30">
            <AvatarFallback className="bg-white/15 text-white">{initials(name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-lg font-semibold">{name}</div>
            <div className="text-sm text-white/80">
              {classLabel} · Roll {rollNo}
            </div>
            <div className="text-xs text-white/70">Class teacher: {classTeacher}</div>
          </div>
          <div className="text-right">
            <div className="text-[11px] tracking-wide text-white/70 uppercase">Today</div>
            {today ? <StatusBadge status={today.status} /> : <Badge variant="outline" className="border-white/40 text-white">Not marked</Badge>}
          </div>
        </div>
      </PhoneCard>

      {totalDue > 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-ink/20 bg-amber-soft p-4" data-testid="fee-due-banner">
          <Coins className="size-5 shrink-0 text-amber-ink" aria-hidden />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-amber-ink">{formatINR(totalDue)} fee due</div>
            <div className="text-xs text-amber-ink/80">
              {dueLines.length} pending {dueLines.length === 1 ? 'line' : 'lines'} · earliest {formatDateShort(dueLines.map((d) => d.dueDate).sort()[0])}
            </div>
          </div>
          <Button size="sm" variant="accent" asChild>
            <Link to={`/parent/fees?pay=1&child=${childId}`}>Pay now</Link>
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-3 gap-2">
        <QuickAction to={`/parent/attendance?leave=1&child=${childId}`} icon={CalendarPlus} label="Apply leave" testId="qa-leave" />
        <QuickAction to={`/parent/more/ptm?child=${childId}`} icon={Users} label="Book PTM" testId="qa-ptm" />
        <QuickAction to={`/parent/more/requests?new=1&child=${childId}`} icon={MessageSquarePlus} label="Raise request" testId="qa-request" />
      </div>

      <PhoneCard title="Today's classes" action={<span className="text-xs text-muted-foreground">{weekday === 0 ? 'Sunday' : `${nextPeriods.length} of ${periodsToday.length}`}</span>}>
        {nextPeriods.length ? (
          <ul className="divide-y divide-line">
            {nextPeriods.map(({ slot, def }) => (
              <li key={slot.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-14 shrink-0 text-xs text-muted-foreground tabular">{def?.start}</span>
                <span className="flex-1 font-medium">{lookup.subjectName(slot.subjectId)}</span>
                <span className="truncate text-xs text-muted-foreground">{staff.name(slot.teacherId)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState compact icon={Clock} title="No classes today" />
        )}
      </PhoneCard>

      <PhoneCard
        title="Homework due"
        action={
          <Badge variant={pendingHomework.length ? 'warning' : 'success'}>
            {pendingHomework.length ? `${pendingHomework.length} pending` : 'All done'}
          </Badge>
        }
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

      {allocation ? (
        <PhoneCard
          title="School bus"
          action={
            <Button variant="link" size="sm" className="h-auto p-0" asChild>
              <Link to={`/parent/more/transport?child=${childId}`}>Track bus</Link>
            </Button>
          }
        >
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal-ink">
              <Bus className="size-5" aria-hidden />
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <div className="font-medium">{transport.routeName(allocation.routeId)}</div>
              <div className="text-xs text-muted-foreground">
                Stop: {stop?.name ?? '—'} · pickup {stop?.pickupTime ?? '—'}
              </div>
              {bus ? (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                  <StatusBadge status={bus.status} />
                  {bus.status === 'Running' ? (
                    <span className="text-muted-foreground">
                      At {bus.currentStop ?? 'depot'} → {bus.nextStop ?? 'School'} · ETA {bus.etaMins ?? '—'} min
                      {bus.delayMins > 0 ? <span className="text-amber-ink"> · {bus.delayMins} min late</span> : null}
                    </span>
                  ) : bus.status === 'Completed' ? (
                    <span className="text-muted-foreground">Reached school</span>
                  ) : (
                    <span className="text-muted-foreground">Trip not started yet</span>
                  )}
                </div>
              ) : null}
            </div>
          </div>
          <DemoNotice className="mt-3">GPS positions are simulated from the trip's current stop.</DemoNotice>
        </PhoneCard>
      ) : null}

      <PhoneCard
        title="Notices"
        action={
          <Button variant="link" size="sm" className="h-auto p-0" asChild>
            <Link to={`/parent/more/notices?child=${childId}`}>See all</Link>
          </Button>
        }
      >
        {myNotices.length ? (
          <ul className="divide-y divide-line">
            {myNotices.map((n) => (
              <li key={n.id}>
                <Link to={`/parent/more/notices?id=${n.id}&child=${childId}`} className="flex items-start gap-3 py-2.5 text-sm">
                  <Bell className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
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
        ) : (
          <EmptyState compact title="No notices yet" />
        )}
      </PhoneCard>

      <PhoneCard title="Coming up">
        {events.length ? (
          <ul className="divide-y divide-line">
            {events.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2.5 text-sm">
                <div className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-paper-2 py-1">
                  <span className="text-base leading-none font-semibold">{e.startDate.slice(8)}</span>
                  <span className="text-[10px] text-muted-foreground uppercase">{formatDateShort(e.startDate).slice(3)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{e.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {e.type}
                    {e.endDate !== e.startDate ? ` · until ${formatDateShort(e.endDate)}` : ''}
                  </div>
                </div>
                <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState compact title="No upcoming events" />
        )}
      </PhoneCard>
    </>
  );
}

function QuickAction({ to, icon: Icon, label, testId }: { to: string; icon: typeof Bell; label: string; testId: string }) {
  return (
    <Link
      to={to}
      data-testid={testId}
      className="flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-card px-2 py-3 text-center text-xs font-medium transition-colors hover:bg-muted"
    >
      <span className="flex size-9 items-center justify-center rounded-full bg-teal-soft text-teal-ink">
        <Icon className="size-4" aria-hidden />
      </span>
      {label}
    </Link>
  );
}
