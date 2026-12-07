import { Bus, CalendarDays, HeartPulse, LogOut, Megaphone, MessageSquarePlus, Repeat, RotateCcw, UserRound, Users } from 'lucide-react';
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

import { ChildSwitcher } from '../components/child-switcher';
import { MenuGroup, MenuRow } from '../components/list-row';
import { useParentChild } from '../use-parent-child';

export function ParentMorePage() {
  const navigate = useNavigate();
  const user = useSession((s) => s.user);
  const signOut = useSession((s) => s.signOut);
  const switchRole = useSession((s) => s.switchRole);
  const reset = useResetDemo();
  const ctx = useParentChild();
  const [roleOpen, setRoleOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const otherRoles = (user?.roles ?? []).filter((r) => r !== user?.activeRole);
  const child = ctx.child;

  return (
    <MobilePage title="More">
      <PhoneCard>
        <div className="flex items-center gap-3">
          <Avatar className="size-12">
            <AvatarFallback className="bg-navy text-primary-foreground">{initials(user?.name ?? '')}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{user?.name}</div>
            <div className="text-xs text-muted-foreground">{ctx.guardian?.relation ?? 'Parent'} · {ctx.children.length} ward{ctx.children.length === 1 ? '' : 's'}</div>
          </div>
        </div>
      </PhoneCard>

      <ChildSwitcher ctx={ctx} />

      <MenuGroup title="For your ward">
        <MenuRow icon={UserRound} label="Profile" hint="Guardian and ward details" to="/parent/more/profile" />
        <MenuRow icon={CalendarDays} label="Calendar" hint="Ward's classes, attendance & events" to="/parent/calendar" />
        <MenuRow icon={Bus} label="Transport" hint="Route, stop and live bus" to={`/parent/more/transport${child ? `?child=${child.id}` : ''}`} />
        <MenuRow icon={HeartPulse} label="Health" hint="Medical information" to={`/parent/more/health${child ? `?child=${child.id}` : ''}`} />
      </MenuGroup>

      <MenuGroup title="School">
        <MenuRow icon={Megaphone} label="Notices" hint="Published circulars" to={`/parent/more/notices${child ? `?child=${child.id}` : ''}`} />
        <MenuRow icon={Users} label="PTM" hint="Book a parent-teacher slot" to={`/parent/more/ptm${child ? `?child=${child.id}` : ''}`} />
        <MenuRow icon={MessageSquarePlus} label="Requests" hint="Raise or track a request" to={`/parent/more/requests${child ? `?child=${child.id}` : ''}`} />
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
        description="All changes you made in this demo (leave requests, payments, requests) will be replaced with the sample data. You stay signed in."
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
