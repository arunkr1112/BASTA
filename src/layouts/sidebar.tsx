import { ChevronDown, School } from 'lucide-react';
import { useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router';

import { DESKTOP_NAV, type NavGroup } from '@/app/navigation';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { cn } from '@/lib/utils';

interface SidebarProps {
  onNavigate?: () => void;
  className?: string;
}

export function useVisibleNav(): NavGroup[] {
  const perms = usePermissions();
  return useMemo(
    () =>
      DESKTOP_NAV.map((g) => ({
        ...g,
        items: g.items.filter((it) => !it.permission || perms.has(it.permission)),
      })).filter((g) => g.items.length > 0),
    [perms],
  );
}

export function Sidebar({ onNavigate, className }: SidebarProps) {
  const groups = useVisibleNav();
  const location = useLocation();

  const activeGroupId = useMemo(() => {
    const path = location.pathname;
    for (const g of groups) {
      if (g.items.some((it) => (it.end ? path === it.to : path.startsWith(it.to)))) return g.id;
    }
    return groups[0]?.id ?? null;
  }, [groups, location.pathname]);

  const [open, setOpen] = useState<Record<string, boolean>>({});
  const isOpen = (id: string) => open[id] ?? id === activeGroupId;

  return (
    <nav
      aria-label="Primary"
      className={cn('flex h-full flex-col bg-sidebar text-sidebar-foreground', className)}
    >
      <div className="flex h-14 items-center gap-2.5 px-4">
        <div className="flex size-8 items-center justify-center rounded-lg bg-white/10 text-orange">
          <School className="size-4" />
        </div>
        <span className="font-display text-lg font-semibold tracking-tight text-white">
          Vidyalaya
        </span>
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto px-2 pb-4">
        {groups.map((group) => {
          const single = group.id === 'overview';
          const Icon = group.icon;
          const opened = isOpen(group.id);
          return (
            <div key={group.id} className="mb-1">
              {single ? null : (
                <button
                  type="button"
                  onClick={() => setOpen((s) => ({ ...s, [group.id]: !opened }))}
                  aria-expanded={opened}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-white',
                    group.id === activeGroupId && 'text-white',
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  <span className="flex-1 truncate">{group.label}</span>
                  <ChevronDown
                    className={cn('size-3.5 transition-transform', opened ? 'rotate-0' : '-rotate-90')}
                    aria-hidden
                  />
                </button>
              )}
              {single || opened ? (
                <ul className={cn('space-y-0.5', single ? '' : 'mt-0.5 mb-2 ml-3 border-l border-sidebar-border pl-2')}>
                  {group.items.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] transition-colors',
                            single ? 'font-medium' : '',
                            isActive
                              ? 'bg-white/12 text-white'
                              : 'text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-white',
                          )
                        }
                      >
                        {single ? <Icon className="size-4 shrink-0" aria-hidden /> : null}
                        <span className="truncate">{item.label}</span>
                        {item.dashboard ? (
                          <span className="ml-auto rounded bg-orange/20 px-1.5 py-px text-[10px] font-semibold tracking-wide text-orange uppercase">
                            Dash
                          </span>
                        ) : null}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
