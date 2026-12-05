import { useRef, type KeyboardEvent } from 'react';

import { ATTENDANCE_STATUSES, type AttendanceStatus } from '@/features/attendance/types';
import { STATUS_ACTIVE_CLASS } from '@/features/attendance/utils';
import { cn } from '@/lib/utils';

interface StatusSegmentedProps {
  value: AttendanceStatus | undefined;
  onChange: (status: AttendanceStatus) => void;
  /** Accessible name for the group, e.g. the student's name. */
  label: string;
  disabled?: boolean;
  className?: string;
}

const SHORT: Record<AttendanceStatus, string> = {
  Present: 'P',
  Absent: 'A',
  Late: 'L',
  Leave: 'Lv',
  'Half day': 'H',
};

/**
 * Radio-group style status picker. Real buttons with roving tabindex so the
 * whole group is one tab stop and arrow keys move between options.
 */
export function StatusSegmented({ value, onChange, label, disabled, className }: StatusSegmentedProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeIndex = value ? ATTENDANCE_STATUSES.indexOf(value) : -1;

  const focusAndSelect = (index: number) => {
    const next = (index + ATTENDANCE_STATUSES.length) % ATTENDANCE_STATUSES.length;
    refs.current[next]?.focus();
    onChange(ATTENDANCE_STATUSES[next]!);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (disabled) return;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        e.preventDefault();
        focusAndSelect(index + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        e.preventDefault();
        focusAndSelect(index - 1);
        break;
      case 'Home':
        e.preventDefault();
        focusAndSelect(0);
        break;
      case 'End':
        e.preventDefault();
        focusAndSelect(ATTENDANCE_STATUSES.length - 1);
        break;
      default:
        break;
    }
  };

  return (
    <div role="radiogroup" aria-label={`Attendance status for ${label}`} className={cn('inline-flex rounded-lg border border-line bg-card p-0.5', className)}>
      {ATTENDANCE_STATUSES.map((status, i) => {
        const checked = status === value;
        // The checked option is the tab stop; when nothing is checked, the first one is.
        const tabIndex = checked || (activeIndex === -1 && i === 0) ? 0 : -1;
        return (
          <button
            key={status}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={status}
            title={status}
            tabIndex={tabIndex}
            disabled={disabled}
            onClick={() => onChange(status)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'h-8 min-w-9 rounded-md border border-transparent px-2 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50',
              checked ? STATUS_ACTIVE_CLASS[status] : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <span className="sm:hidden">{SHORT[status]}</span>
            <span className="hidden sm:inline">{status}</span>
          </button>
        );
      })}
    </div>
  );
}
