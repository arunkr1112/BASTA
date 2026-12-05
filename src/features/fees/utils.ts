import { addMonths, format, parseISO } from 'date-fns';

import type { LedgerEntry, Receipt } from '@/features/fees/types';

/** Outstanding balance of a ledger line: amount − concession + fine − paid (never negative). */
export const outstanding = (e: Pick<LedgerEntry, 'amount' | 'concession' | 'fine' | 'paid'>) =>
  Math.max(0, e.amount - e.concession + e.fine - e.paid);

export const isCollectable = (e: LedgerEntry) => (e.status === 'Due' || e.status === 'Partial') && outstanding(e) > 0;

export type AgeingBucket = 'all' | '30' | '60' | '90';

export const AGEING_OPTIONS: { value: AgeingBucket; label: string; min: number }[] = [
  { value: 'all', label: 'All overdue', min: 0 },
  { value: '30', label: '30+ days', min: 30 },
  { value: '60', label: '60+ days', min: 60 },
  { value: '90', label: '90+ days', min: 90 },
];

export function overdueTone(days: number): 'default' | 'warning' | 'danger' {
  if (days >= 60) return 'danger';
  if (days >= 30) return 'warning';
  return 'default';
}

/** yyyy-MM for the month after `iso` (yyyy-MM-dd). */
export function nextMonthOf(iso: string): string {
  return format(addMonths(parseISO(`${iso.slice(0, 7)}-01`), 1), 'yyyy-MM');
}

/** "Dec 2026" from yyyy-MM. */
export function monthLabel(month: string): string {
  return format(parseISO(`${month}-01`), 'MMM yyyy');
}

/** "Tuition fee" from "Tuition fee · Nov 2026". */
export function headOfLabel(label: string): string {
  return label.split(' · ')[0]?.trim() || label;
}

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function below1000(n: number): string {
  const parts: string[] = [];
  if (n >= 100) {
    parts.push(`${ONES[Math.floor(n / 100)]} hundred`);
    n %= 100;
  }
  if (n >= 20) {
    parts.push(ONES[n % 10] ? `${TENS[Math.floor(n / 10)]}-${ONES[n % 10]}` : TENS[Math.floor(n / 10)]!);
  } else if (n > 0) {
    parts.push(ONES[n]!);
  }
  return parts.join(' ');
}

/** Indian-system amount in words, e.g. "Rupees twelve thousand five hundred only". */
export function amountInWords(amount: number): string {
  const n = Math.round(Math.abs(amount));
  if (n === 0) return 'Rupees zero only';
  const crore = Math.floor(n / 10_000_000);
  const lakh = Math.floor((n % 10_000_000) / 100_000);
  const thousand = Math.floor((n % 100_000) / 1000);
  const rest = n % 1000;
  const parts: string[] = [];
  if (crore) parts.push(`${below1000(crore)} crore`);
  if (lakh) parts.push(`${below1000(lakh)} lakh`);
  if (thousand) parts.push(`${below1000(thousand)} thousand`);
  if (rest) parts.push(below1000(rest));
  return `Rupees ${parts.join(' ')} only`;
}

export const sumReceipts = (receipts: Receipt[]) => receipts.reduce((a, r) => a + r.amount, 0);

export const PRINT_STYLES = `
@media print {
  body * { visibility: hidden !important; }
  .receipt-print, .receipt-print * { visibility: visible !important; }
  .receipt-print { position: fixed; inset: 0; padding: 24px; background: var(--card); overflow: visible; }
  .receipt-no-print { display: none !important; }
}
`;
