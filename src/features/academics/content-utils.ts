import { addDays, endOfWeek, format, parseISO, startOfWeek } from 'date-fns';

import type { CalendarEvent, Homework, Syllabus } from '@/features/academics/types';
import { DEMO_TODAY, DEMO_TODAY_ISO } from '@/mocks/rng';

/** Brand-token chip classes used to colour subjects consistently across the timetable. */
export const SUBJECT_PALETTE = [
  'bg-paper-2 text-ink',
  'bg-teal-soft text-teal-ink',
  'bg-amber-soft text-amber-ink',
  'bg-navy/10 text-navy',
  'bg-red-soft text-destructive',
  'bg-orange/20 text-ink',
  'bg-teal/15 text-teal-ink',
  'bg-line text-ink-2',
] as const;

export function subjectClass(index: number): string {
  return SUBJECT_PALETTE[((index % SUBJECT_PALETTE.length) + SUBJECT_PALETTE.length) % SUBJECT_PALETTE.length]!;
}

/** Chip classes per calendar event type. */
export const EVENT_TYPE_CLASS: Record<CalendarEvent['type'], string> = {
  Holiday: 'bg-red-soft text-destructive',
  Vacation: 'bg-amber-soft text-amber-ink',
  Exam: 'bg-navy/10 text-navy',
  PTM: 'bg-teal-soft text-teal-ink',
  Event: 'bg-orange/20 text-ink',
  'Working day': 'bg-paper-2 text-ink-2',
};

/** "Rahul Verma" → "R. Verma"; single names are returned as-is. */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return name;
  return `${parts[0]![0]!.toUpperCase()}. ${parts[parts.length - 1]}`;
}

export function toISODate(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

/** Monday–Saturday range (ISO dates) of the demo "current" week. */
export function demoWeekRange(): { start: string; end: string } {
  const start = startOfWeek(DEMO_TODAY, { weekStartsOn: 1 });
  const end = addDays(endOfWeek(DEMO_TODAY, { weekStartsOn: 1 }), -1);
  return { start: toISODate(start), end: toISODate(end) };
}

export const isInRange = (date: string, start: string, end: string) => date >= start && date <= end;

export function isThisDemoWeek(date: string): boolean {
  const { start, end } = demoWeekRange();
  return isInRange(date, start, end);
}

export function dayOfWeekLabel(iso: string): string {
  return format(parseISO(iso), 'EEE');
}

/** Completed chapters / total, 0–100. */
export function coveragePercent(s: Pick<Syllabus, 'chapters'>): number {
  if (!s.chapters.length) return 0;
  const done = s.chapters.filter((c) => c.status === 'Completed').length;
  return Math.round((done / s.chapters.length) * 100);
}

/** A subject is "behind" when under half of its chapters are complete. */
export const BEHIND_THRESHOLD = 50;

export function homeworkCompletion(h: Pick<Homework, 'submissions'>): { done: number; total: number; percent: number } {
  const total = h.submissions.length;
  const done = h.submissions.filter((s) => s.status !== 'Pending').length;
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

export const isOverdue = (h: Pick<Homework, 'dueDate'>) => h.dueDate < DEMO_TODAY_ISO;

/** Simulated meeting link; no real conferencing provider is contacted. */
export function demoMeetingLink(platform: string): string {
  const host = platform === 'Zoom' ? 'zoom.example.com' : platform === 'Microsoft Teams' ? 'teams.example.com' : 'meet.example.com';
  const code = Math.random().toString(36).slice(2, 10);
  return `https://${host}/demo-${code}`;
}
