import { Bell, LogOut, Menu, Moon, RefreshCw, Sun, UserCog } from 'lucide-react';
import { useNavigate } from 'react-router';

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
        <span className="hidden rounded-md border border-line bg-card px-2 py-1 text-xs text-muted-foreground sm:inline-block">
          Session 2026–27
        </span>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? <Sun /> : <Moon />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Toggle theme</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Notifications" onClick={() => navigate('/approvals')}>
              <Bell />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Notifications</TooltipContent>
        </Tooltip>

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
