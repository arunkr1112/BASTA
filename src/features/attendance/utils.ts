import type { AttendanceStatus, SectionDaySummary } from '@/features/attendance/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** True for a well-formed, real calendar date in yyyy-MM-dd form. */
export function isValidISODate(value: string | null | undefined): value is string {
  if (!value || !ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Reads a date query param, falling back to the demo "today". */
export function normalizeDateParam(value: string | null | undefined): string {
  return isValidISODate(value) ? value : DEMO_TODAY_ISO;
}

export function isSunday(iso: string): boolean {
  return new Date(`${iso}T00:00:00`).getDay() === 0;
}

/** Whole days from `fromIso` to `toIso` (positive when `toIso` is later). */
export function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T00:00:00`).getTime();
  const to = new Date(`${toIso}T00:00:00`).getTime();
  return Math.round((to - from) / 86_400_000);
}

/** `iso` offset by `days` (negative goes back), as a yyyy-MM-dd string. */
export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Statuses that count towards the "present" percentage, mirroring the repository. */
export const COUNTED_PRESENT: ReadonlySet<AttendanceStatus> = new Set(['Present', 'Late', 'Half day']);

/** Percentage of students present for a marked section day; 0 when unmarked or empty. */
export function sectionPercent(summary: Pick<SectionDaySummary, 'present' | 'total' | 'marked'>): number {
  if (!summary.marked || summary.total === 0) return 0;
  return Math.round((summary.present / summary.total) * 100);
}

/** Tone for a percentage against the configured minimum. */
export function percentTone(percent: number, minimum: number): 'success' | 'warning' | 'danger' {
  if (percent >= minimum) return 'success';
  if (percent >= minimum - 10) return 'warning';
  return 'danger';
}

/** Tailwind classes for the coloured active state of a status control. */
export const STATUS_ACTIVE_CLASS: Record<AttendanceStatus, string> = {
  Present: 'bg-teal text-white border-teal',
  Absent: 'bg-destructive text-destructive-foreground border-destructive',
  Late: 'bg-amber-ink text-white border-amber-ink',
  Leave: 'bg-navy text-primary-foreground border-navy',
  'Half day': 'bg-orange text-navy border-orange',
};

/** Statuses that should carry a remark. */
export const REMARK_STATUSES: ReadonlySet<AttendanceStatus> = new Set(['Absent', 'Leave']);
