import { Bell, CalendarRange, Check, LogOut, Menu, Moon, RefreshCw, Sun, UserCog } from 'lucide-react';
import { useNavigate } from 'react-router';

import { useActiveSession } from '@/features/access/hooks/use-active-session';
import { useMyNotifications } from '@/features/approvals/hooks';
import { formatDateTime } from '@/lib/format';
import { ROLE_META } from '@/types/auth';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useResetDemo } from '@/services/demo/use-reset-demo';
import { cn } from '@/lib/utils';
import { initials } from '@/lib/format';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import { DropdownMenuRadioItem } from '@/components/ui/dropdown-menu-radio';

interface TopbarProps {
  onMenu?: () => void;
  title?: string;
}

export function Topbar({ onMenu, title }: TopbarProps) {
  const user = useSession((s) => s.user);
  const signOut = useSession((s) => s.signOut);
  const switchRole = useSession((s) => s.switchRole);
  const theme = useUi((s) => s.theme);
  const toggleTheme = useUi((s) => s.toggleTheme);
  const navigate = useNavigate();
  const reset = useResetDemo();
  const session = useActiveSession();
  const notifications = useMyNotifications();
  const unreadCount = notifications.filter((n) => !n.read).length;

  if (!user) return null;

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-background/85 px-4 backdrop-blur">
      {onMenu ? (
        <Button variant="ghost" size="icon-sm" className="lg:hidden" onClick={onMenu} aria-label="Open menu">
          <Menu />
        </Button>
      ) : null}
      {title ? <div className="truncate font-medium">{title}</div> : null}
      <div className="ml-auto flex items-center gap-1.5">
        {session.canSwitch ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'hidden items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors sm:inline-flex',
                  session.isHistory
                    ? 'border-orange/40 bg-orange/10 text-orange'
                    : 'border-line bg-card text-muted-foreground hover:bg-paper-2',
                )}
                aria-label="Change academic session"
                data-testid="session-switcher"
              >
                <CalendarRange className="size-3.5" />
                <span>Session {session.session.label}</span>
                {session.isHistory ? <span className="font-semibold">· History</span> : null}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="flex items-center gap-1.5">
                <CalendarRange className="size-3.5" /> Academic session
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {session.options.map((s) => (
                <DropdownMenuItem key={s.id} onSelect={() => session.select(s.id)}>
                  <span className="flex-1">
                    {s.label}
                    {s.current ? <span className="ml-1.5 text-xs text-muted-foreground">(current)</span> : null}
                  </span>
                  {s.id === session.session.id ? <Check className="size-4 text-navy" /> : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <span className="hidden rounded-md border border-line bg-card px-2 py-1 text-xs text-muted-foreground sm:inline-block">
            Session {session.session.label}
          </span>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? <Sun /> : <Moon />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Toggle theme</TooltipContent>
        </Tooltip>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Notifications" className="relative">
              <Bell />
              {unreadCount > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-orange px-1 text-[10px] font-bold text-navy">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              ) : null}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel className="flex items-center justify-between">
              <span>Notifications</span>
              {unreadCount > 0 ? <span className="text-xs font-normal text-muted-foreground">{unreadCount} unread</span> : null}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {notifications.length === 0 ? (
              <div className="px-2 py-6 text-center text-sm text-muted-foreground">You're all caught up.</div>
            ) : (
              notifications.slice(0, 8).map((n) => (
                <DropdownMenuItem
                  key={n.id}
                  className="flex-col items-start gap-0.5"
                  onSelect={() => navigate(`/approvals?open=${n.approvalId}`)}
                >
                  <div className="flex w-full items-center gap-2">
                    {!n.read ? <span className="size-2 shrink-0 rounded-full bg-orange" aria-label="unread" /> : null}
                    <span className="flex-1 truncate font-medium text-foreground">#{n.requestId} · {n.title}</span>
                  </div>
                  <span className="pl-4 text-xs text-muted-foreground">{formatDateTime(n.at)}</span>
                </DropdownMenuItem>
              ))
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate('/approvals')}>View all approvals</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="ml-1 flex items-center gap-2 rounded-full border border-line bg-card py-1 pr-3 pl-1 text-sm hover:bg-paper-2"
              data-testid="user-menu"
            >
              <Avatar className="size-7">
                <AvatarFallback>{initials(user.name)}</AvatarFallback>
              </Avatar>
              <span className="hidden max-w-32 truncate sm:inline">{user.name}</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel>
              <div className="font-medium text-foreground">{user.name}</div>
              <div className="text-xs font-normal">{ROLE_META[user.activeRole].label}</div>
            </DropdownMenuLabel>
            {user.roles.length > 1 ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="flex items-center gap-1">
                  <UserCog className="size-3.5" /> Switch role
                </DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={user.activeRole}
                  onValueChange={(v) => {
                    switchRole(v as typeof user.activeRole);
                    navigate(ROLE_META[v as typeof user.activeRole].home);
                  }}
                >
                  {user.roles.map((r) => (
                    <DropdownMenuRadioItem key={r} value={r}>
                      {ROLE_META[r].label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => reset.mutate()} disabled={reset.isPending}>
              <RefreshCw /> Reset demo data
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                signOut();
                navigate('/login');
              }}
            >
              <LogOut /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
