import { School } from 'lucide-react';
import { useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router';

import { DESKTOP_NAV, type NavGroup } from '@/app/navigation';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { usePendingApprovalCount } from '@/features/approvals/hooks';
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

/** Rotating chevron drawn with borders, matching the prototype's `.ngroup:after`. */
function Caret({ open }: { open: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'mr-1 size-[7px] shrink-0 rotate-45 border-r-2 border-b-2 border-muted-foreground transition-transform',
        open ? 'rotate-45' : '-rotate-45',
      )}
    />
  );
}

export function Sidebar({ onNavigate, className }: SidebarProps) {
  const groups = useVisibleNav();
  const location = useLocation();
  const pending = usePendingApprovalCount();

  const activeGroupId = useMemo(() => {
    const path = location.pathname;
    for (const g of groups) {
      if (g.items.some((it) => (it.end ? path === it.to : path.startsWith(it.to)))) return g.id;
    }
    return null;
  }, [groups, location.pathname]);

  const [open, setOpen] = useState<Record<string, boolean>>({});
  const isOpen = (id: string) => open[id] ?? id === activeGroupId;

  const itemClasses = (active: boolean) =>
    cn(
      'flex min-h-[42px] items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition-colors',
      active ? 'bg-navy text-white dark:bg-white/15' : 'text-ink-2 hover:bg-paper-2',
    );

  return (
    <nav
      aria-label="Primary"
      className={cn('flex h-full flex-col gap-1 overflow-y-auto border-r border-line bg-card px-4 py-6', className)}
    >
      <div className="mb-4 flex items-center gap-3 px-2">
        <div className="flex size-9 items-center justify-center rounded-xl bg-navy text-orange">
          <School className="size-5" />
        </div>
        <span className="font-display text-[22px] font-bold text-foreground">Vidyalaya</span>
      </div>

      {groups.map((group) => {
        const single = group.id === 'overview';
        const Icon = group.icon;
        const opened = isOpen(group.id);

        if (single) {
          return (
            <ul key={group.id} className="flex flex-col gap-1">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} onClick={onNavigate} className={({ isActive }) => itemClasses(isActive)}>
                    <Icon className="size-[18px] shrink-0" aria-hidden />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.to === '/approvals' && pending.data ? (
                      <span className="rounded-full bg-orange px-2 py-0.5 text-xs font-bold text-navy">{pending.data}</span>
                    ) : null}
                  </NavLink>
                </li>
              ))}
            </ul>
          );
        }

        return (
          <div key={group.id}>
            <button
              type="button"
              onClick={() => setOpen((s) => ({ ...s, [group.id]: !opened }))}
              aria-expanded={opened}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 pt-4 text-left text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase transition-colors hover:text-ink-2"
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              <span className="flex-1 truncate">{group.label}</span>
              <Caret open={opened} />
            </button>
            {opened ? (
              <ul className="flex flex-col gap-1">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onNavigate}
                      className={({ isActive }) => cn(itemClasses(isActive), 'min-h-[38px] pl-10 text-[13.5px]')}
                    >
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.dashboard ? (
                        <DashTag active={location.pathname.startsWith(item.to)} />
                      ) : null}
                    </NavLink>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}

function DashTag({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        'ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase',
        active ? 'bg-white/20 text-white' : 'bg-[#E8EAF8] text-[#2A3070] dark:bg-white/10 dark:text-ink-2',
      )}
    >
      Dash
    </span>
  );
}
