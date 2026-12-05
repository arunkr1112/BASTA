import type { LibraryRules, Loan } from '@/features/library/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const DAY_MS = 86_400_000;

/** Whole days between two ISO dates (positive when `b` is after `a`). */
export function daysBetween(a: string, b: string): number {
  return Math.round((new Date(`${b}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()) / DAY_MS);
}

/** Days a loan is past its due date as of `on` (0 when not yet due). */
export function daysOverdue(loan: Pick<Loan, 'dueOn'>, on = DEMO_TODAY_ISO): number {
  return Math.max(0, daysBetween(loan.dueOn, on));
}

export function isOverdue(loan: Pick<Loan, 'dueOn' | 'status'>, on = DEMO_TODAY_ISO): boolean {
  return loan.status === 'Issued' && loan.dueOn < on;
}

/** Fine the rules would charge if the book were returned on `on` (capped at maxFine). */
export function finePreview(loan: Pick<Loan, 'dueOn'>, rules: Pick<LibraryRules, 'finePerDay' | 'maxFine'>, on = DEMO_TODAY_ISO): number {
  return Math.min(rules.maxFine, daysOverdue(loan, on) * rules.finePerDay);
}

/** Amount outstanding on a loan: recorded fine, or the accrued preview while still issued. */
export function outstandingFine(loan: Loan, rules: Pick<LibraryRules, 'finePerDay' | 'maxFine'>, on = DEMO_TODAY_ISO): number {
  if (loan.finePaid) return 0;
  if (loan.status === 'Issued') return finePreview(loan, rules, on);
  return loan.fine;
}

export function pluralise(n: number, singular: string, plural = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : plural}`;
}
