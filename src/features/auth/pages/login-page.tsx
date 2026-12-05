import { ArrowRight, School } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { initials } from '@/lib/format';
import { cn } from '@/lib/utils';
import { DEMO_USERS, type DemoUser } from '@/mocks/demo-users';
import { useSession } from '@/store/session';
import { ROLE_META } from '@/types/auth';

export function LoginPage() {
  const signIn = useSession((s) => s.signIn);
  const navigate = useNavigate();
  const location = useLocation();
  const [selected, setSelected] = useState<DemoUser>(DEMO_USERS[0]!);

  const from = (location.state as { from?: string } | null)?.from;

  const enter = (u: DemoUser) => {
    const activeRole = u.roles[0]!;
    signIn({
      id: u.id,
      name: u.name,
      roles: u.roles,
      activeRole,
      staffId: u.staffId,
      studentId: u.studentId,
      parentId: u.parentId,
    });
    navigate(from && ROLE_META[activeRole].shell === 'desktop' ? from : ROLE_META[activeRole].home, {
      replace: true,
    });
  };

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-10 lg:grid-cols-[1fr_1.4fr] lg:py-16">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-navy text-orange">
              <School className="size-5" />
            </div>
            <span className="font-display text-xl font-semibold">Vidyalaya</span>
          </Link>
          <h1 className="mt-8 font-display text-3xl font-semibold sm:text-4xl">Sign in to the demo</h1>
          <p className="mt-3 text-muted-foreground">
            Pick who you want to be. Each persona gets the navigation, dashboards and data that
            role would see. You can switch roles later from the top-right menu.
          </p>
          <div className="mt-6 rounded-xl border border-amber-ink/20 bg-amber-soft p-4 text-sm text-amber-ink">
            This is a demo sign-in, not real authentication. No passwords are stored. Data is kept in
            this browser only.
          </div>

          <div className="mt-8 hidden rounded-2xl border border-line bg-card p-5 lg:block">
            <div className="flex items-center gap-3">
              <Avatar className="size-11">
                <AvatarFallback className="text-sm">{initials(selected.name)}</AvatarFallback>
              </Avatar>
              <div>
                <div className="font-medium">{selected.name}</div>
                <div className="text-xs text-muted-foreground">
                  {selected.designation ?? ROLE_META[selected.roles[0]!].label}
                </div>
              </div>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{selected.hint}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {selected.roles.map((r) => (
                <Badge key={r} variant="info">
                  {ROLE_META[r].label}
                </Badge>
              ))}
            </div>
            <Button className="mt-5 w-full" size="lg" onClick={() => enter(selected)} data-testid="login-continue">
              Continue as {selected.name.split(' ')[0]} <ArrowRight />
            </Button>
          </div>
        </div>

        <div>
          <div className="mb-3 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Demo personas
          </div>
          <ul className="grid gap-2 sm:grid-cols-2" role="list">
            {DEMO_USERS.map((u) => {
              const active = u.id === selected.id;
              return (
                <li key={u.id}>
                  <button
                    type="button"
                    data-testid={`persona-${u.roles[0]}`}
                    onClick={() => setSelected(u)}
                    onDoubleClick={() => enter(u)}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-xl border bg-card p-3 text-left transition-colors hover:bg-paper-2/70 focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none',
                      active ? 'border-navy ring-1 ring-navy' : 'border-line',
                    )}
                    aria-pressed={active}
                  >
                    <Avatar>
                      <AvatarFallback>{initials(u.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium">{u.name}</span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        {u.roles.map((r) => (
                          <span key={r} className="text-xs text-muted-foreground">
                            {ROLE_META[r].label}
                            {u.roles.length > 1 && r !== u.roles[u.roles.length - 1] ? ' ·' : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 lg:hidden">
            <Button className="w-full" size="lg" onClick={() => enter(selected)} data-testid="login-continue-mobile">
              Continue as {selected.name.split(' ')[0]} <ArrowRight />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
