import { BookMarked, CalendarDays, CalendarRange, ClipboardCheck, LogOut, Megaphone, Repeat, RotateCcw, UserRound, Video } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useStaffMember } from '@/features/staff/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { initials } from '@/lib/format';
import { useResetDemo } from '@/services/demo/use-reset-demo';
import { useSession } from '@/store/session';
import { ROLE_META, type Role } from '@/types/auth';

import { MenuGroup, MenuRow } from '../components/list-row';
import { useTeacherContext } from '../lib';

export function TeacherMorePage() {
  const navigate = useNavigate();
  const { user, staffId, lookup, classSection } = useTeacherContext();
  const staff = useStaffMember(staffId);
  const perms = usePermissions();
  const signOut = useSession((s) => s.signOut);
  const switchRole = useSession((s) => s.switchRole);
  const reset = useResetDemo();
  const [roleOpen, setRoleOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const otherRoles = (user?.roles ?? []).filter((r) => r !== user?.activeRole);

  return (
    <MobilePage title="More">
      <PhoneCard>
        <div className="flex items-center gap-3">
          <Avatar className="size-12">
            <AvatarFallback className="bg-navy text-primary-foreground">{initials(user?.name ?? '')}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{user?.name}</div>
            <div className="text-xs text-muted-foreground">
              {staff.data?.designation ?? 'Teacher'}
              {classSection ? ` · Class teacher, ${lookup.sectionLabel(classSection.id)}` : ''}
            </div>
          </div>
        </div>
      </PhoneCard>

      <MenuGroup title="Me">
        <MenuRow icon={UserRound} label="Profile" hint="Staff details and contact" to="/teacher/profile" />
        <MenuRow icon={CalendarDays} label="Calendar" hint="Lectures, attendance, events & blocks" to="/teacher/calendar" />
        <MenuRow icon={CalendarDays} label="My timetable" hint="Week view" to="/teacher/timetable" />
        <MenuRow icon={CalendarRange} label="Leave" hint="Requests and balance" to="/teacher/leave" />
      </MenuGroup>

      <MenuGroup title="Teaching">
        <MenuRow icon={Megaphone} label="Notices" hint="Published circulars" to="/teacher/notices" />
        <MenuRow icon={BookMarked} label="Lesson plans" hint="Weekly plans and status" to="/teacher/lesson-plans" />
        <MenuRow icon={Video} label="Online classes" hint="Today and upcoming" to="/teacher/online" />
        {perms.has('approvals:view') ? <MenuRow icon={ClipboardCheck} label="Approvals" hint="Pending requests" to="/teacher/approvals" /> : null}
      </MenuGroup>

      <MenuGroup title="Account">
        {otherRoles.length ? (
          <MenuRow icon={Repeat} label="Switch role" hint={`Now: ${ROLE_META[user!.activeRole].label}`} onClick={() => setRoleOpen(true)} testId="switch-role" />
        ) : null}
        <MenuRow icon={RotateCcw} label="Reset demo data" hint="Restore the sample school" onClick={() => setResetOpen(true)} />
        <MenuRow
          icon={LogOut}
          label="Sign out"
          destructive
          onClick={() => {
            signOut();
            navigate('/login');
          }}
          testId="sign-out"
        />
      </MenuGroup>

      <Sheet open={roleOpen} onOpenChange={setRoleOpen}>
        <SheetContent side="bottom" className="px-4 pb-8">
          <SheetHeader className="px-0">
            <SheetTitle>Switch role</SheetTitle>
            <SheetDescription>You have more than one role. Pick the one to use now.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-2">
            {otherRoles.map((r: Role) => (
              <button
                key={r}
                type="button"
                className="flex min-h-14 items-center gap-3 rounded-xl border border-line px-4 text-left hover:bg-muted"
                onClick={() => {
                  switchRole(r);
                  setRoleOpen(false);
                  navigate(ROLE_META[r].home);
                }}
              >
                <span className="flex-1">
                  <span className="block text-sm font-medium">{ROLE_META[r].label}</span>
                  <span className="block text-xs text-muted-foreground">{ROLE_META[r].description}</span>
                </span>
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset demo data?"
        description="All changes you made in this demo (attendance, marks, homework, leave) will be replaced with the sample data. You stay signed in."
        confirmLabel="Reset"
        destructive
        loading={reset.isPending}
        onConfirm={async () => {
          await reset.mutateAsync();
          setResetOpen(false);
        }}
      />
    </MobilePage>
  );
}
