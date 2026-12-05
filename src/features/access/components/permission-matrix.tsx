import { Check, X } from 'lucide-react';

import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { RESOURCES, RESOURCE_LABELS, actionLabel, type Permission, type Resource } from '@/types/access';

interface PermissionMatrixProps {
  value: Set<Permission>;
  onChange: (next: Set<Permission>) => void;
  readOnly?: boolean;
}

/**
 * Resource × action grid. Each cell is a toggle; a row checkbox selects every
 * action for that resource. Designed for non-engineers: plain labels, no codes.
 */
export function PermissionMatrix({ value, onChange, readOnly }: PermissionMatrixProps) {
  const toggle = (p: Permission) => {
    if (readOnly) return;
    const next = new Set(value);
    if (next.has(p)) next.delete(p);
    else next.add(p);
    onChange(next);
  };
  const setRow = (resource: Resource, on: boolean) => {
    if (readOnly) return;
    const next = new Set(value);
    for (const a of RESOURCES[resource] as readonly string[]) {
      const p = `${resource}:${a}` as Permission;
      if (on) next.add(p);
      else next.delete(p);
    }
    onChange(next);
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-sm">
        <thead className="bg-paper-2/70">
          <tr>
            <th className="w-10 px-3 py-2 text-left">
              <span className="sr-only">Select all actions</span>
            </th>
            <th className="px-3 py-2 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">Module</th>
            <th className="px-3 py-2 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">What this role can do</th>
          </tr>
        </thead>
        <tbody>
          {(Object.keys(RESOURCES) as Resource[]).map((resource) => {
            const actions = RESOURCES[resource] as readonly string[];
            const onCount = actions.filter((a) => value.has(`${resource}:${a}` as Permission)).length;
            const all = onCount === actions.length;
            return (
              <tr key={resource} className="border-t border-line align-top">
                <td className="px-3 py-2.5">
                  <Checkbox
                    aria-label={`All ${RESOURCE_LABELS[resource]} actions`}
                    checked={all ? true : onCount > 0 ? 'indeterminate' : false}
                    disabled={readOnly}
                    onCheckedChange={(v) => setRow(resource, v === true)}
                  />
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <div className="font-medium">{RESOURCE_LABELS[resource]}</div>
                  <div className="text-xs text-muted-foreground">
                    {onCount} of {actions.length}
                  </div>
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1.5">
                    {actions.map((a) => {
                      const p = `${resource}:${a}` as Permission;
                      const on = value.has(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          role="switch"
                          aria-checked={on}
                          disabled={readOnly}
                          onClick={() => toggle(p)}
                          data-testid={`perm-${p}`}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none disabled:cursor-not-allowed',
                            on ? 'border-teal-ink/30 bg-teal-soft text-teal-ink' : 'border-line bg-card text-muted-foreground hover:bg-paper-2',
                          )}
                        >
                          {on ? <Check className="size-3" /> : <X className="size-3 opacity-50" />}
                          {actionLabel(a)}
                        </button>
                      );
                    })}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
