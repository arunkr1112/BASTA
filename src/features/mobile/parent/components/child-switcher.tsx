import { useAcademicsLookup } from '@/features/academics/hooks';
import type { ParentChildContext } from '@/features/mobile/parent/use-parent-child';
import { initials } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Chip row to switch between children; hidden when the guardian has only one. */
export function ChildSwitcher({ ctx }: { ctx: ParentChildContext }) {
  const lookup = useAcademicsLookup();
  if (ctx.children.length < 2) return null;
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Select child">
      {ctx.children.map((c) => {
        const active = c.id === ctx.childId;
        return (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={active}
            data-testid={`child-chip-${c.id}`}
            onClick={() => ctx.selectChild(c.id)}
            className={cn(
              'flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
              active ? 'border-navy bg-navy text-white' : 'border-line bg-card text-foreground hover:bg-muted',
            )}
          >
            <span
              className={cn(
                'flex size-6 items-center justify-center rounded-full text-[11px] font-semibold',
                active ? 'bg-white/20' : 'bg-paper-2 text-muted-foreground',
              )}
            >
              {initials(c.name)}
            </span>
            <span>{c.name.split(' ')[0]}</span>
            <span className={cn('text-xs', active ? 'text-white/70' : 'text-muted-foreground')}>{lookup.sectionLabel(c.sectionId)}</span>
          </button>
        );
      })}
    </div>
  );
}
