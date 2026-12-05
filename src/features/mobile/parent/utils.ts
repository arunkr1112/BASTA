import type { CalendarEvent } from '@/features/academics/types';
import type { Notice } from '@/features/communication/types';
import type { LedgerEntry } from '@/features/fees/types';
import { DEMO_TODAY, DEMO_TODAY_ISO } from '@/mocks/rng';

/** 1 = Monday … 6 = Saturday, 0 = Sunday (no classes), for the demo "today". */
export function demoWeekday(): number {
  return new Date(`${DEMO_TODAY_ISO}T00:00:00`).getDay();
}

/** HH:mm of the demo clock (09:00 IST), used to pick "next" periods. */
export function demoClock(): string {
  return DEMO_TODAY.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' });
}

/** Notices addressed to everyone, to parents/students, or to the child's class/section. */
export function noticeForChild(n: Notice, classId?: string, sectionId?: string): boolean {
  return (
    n.audience === 'All' ||
    n.audience === 'Parents' ||
    n.audience === 'Students' ||
    (!!classId && n.audience === `class:${classId}`) ||
    (!!sectionId && n.audience === `section:${sectionId}`)
  );
}

export function eventForParent(e: CalendarEvent): boolean {
  return e.audience === 'All' || e.audience === 'Parents' || e.audience === 'Students';
}

export function outstanding(e: LedgerEntry): number {
  return Math.max(0, e.amount - e.concession + e.fine - e.paid);
}

export function isDueLine(e: LedgerEntry): boolean {
  return e.status === 'Due' || e.status === 'Partial';
}
