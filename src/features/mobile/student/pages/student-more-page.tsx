import { BookOpenCheck, CalendarDays, Coins, LogOut, Megaphone, Repeat, RotateCcw, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { initials } from '@/lib/format';
import { useResetDemo } from '@/services/demo/use-reset-demo';
import { useSession } from '@/store/session';
import { ROLE_META, type Role } from '@/types/auth';

import { MenuGroup, MenuRow } from '../components/list-row';
import { useStudentContext } from '../lib';

export function StudentMorePage() {
  const navigate = useNavigate();
  const ctx = useStudentContext();
  const signOut = useSession((s) => s.signOut);
  const switchRole = useSession((s) => s.switchRole);
  const reset = useResetDemo();
  const [roleOpen, setRoleOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const otherRoles = (ctx.user?.roles ?? []).filter((r) => r !== ctx.user?.activeRole);

  return (
    <MobilePage title="More">
      <PhoneCard>
        <div className="flex items-center gap-3">
          <Avatar className="size-12">
            <AvatarFallback className="bg-navy text-primary-foreground">{initials(ctx.user?.name ?? '')}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{ctx.user?.name}</div>
            <div className="text-xs text-muted-foreground">{ctx.sectionId ? `Class ${ctx.lookup.sectionLabel(ctx.sectionId)}` : 'Student'}</div>
          </div>
        </div>
      </PhoneCard>

      <MenuGroup title="Me">
        <MenuRow icon={UserRound} label="Profile" hint="My details and guardians" to="/student/more/profile" />
        <MenuRow icon={CalendarDays} label="Calendar" hint="Timetable, attendance, events & blocks" to="/student/calendar" />
        <MenuRow icon={CalendarDays} label="Attendance" hint="Daily record" to="/student/more/attendance" />
        <MenuRow icon={Coins} label="Fees" hint="Dues and receipts (read-only)" to="/student/more/fees" />
      </MenuGroup>

      <MenuGroup title="School">
        <MenuRow icon={Megaphone} label="Notices" hint="Published circulars" to="/student/more/notices" />
        <MenuRow icon={BookOpenCheck} label="Study materials" hint="Notes, worksheets and videos" to="/student/more/materials" />
      </MenuGroup>

      <MenuGroup title="Account">
        {otherRoles.length ? (
          <MenuRow icon={Repeat} label="Switch role" hint={`Now: ${ROLE_META[ctx.user!.activeRole].label}`} onClick={() => setRoleOpen(true)} testId="switch-role" />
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
        description="All changes you made in this demo (homework submissions, re-evaluation requests) will be replaced with the sample data. You stay signed in."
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
