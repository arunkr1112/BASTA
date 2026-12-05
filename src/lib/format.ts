import { format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('en-IN');

/** Format an amount in Indian Rupees, e.g. ₹1,23,456 */
export function formatINR(amount: number): string {
  return inrFormatter.format(amount);
}

/** Format a number with Indian digit grouping, e.g. 1,23,456 */
export function formatNumber(n: number): string {
  return numberFormatter.format(n);
}

/** Format a percentage, e.g. 94% or 94.5% */
export function formatPercent(value: number, digits = 0): string {
  return `${value.toFixed(digits)}%`;
}

function toDate(value: string | Date): Date | null {
  const d = typeof value === 'string' ? parseISO(value) : value;
  return isValid(d) ? d : null;
}

/** 05 Dec 2026 */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = toDate(value);
  return d ? format(d, 'dd MMM yyyy') : '—';
}

/** 05 Dec */
export function formatDateShort(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = toDate(value);
  return d ? format(d, 'dd MMM') : '—';
}

/** 05 Dec 2026, 10:30 AM */
export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = toDate(value);
  return d ? format(d, 'dd MMM yyyy, hh:mm a') : '—';
}

/** 10:30 AM */
export function formatTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = toDate(value);
  return d ? format(d, 'hh:mm a') : '—';
}

/** "3 days ago" */
export function formatRelative(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = toDate(value);
  return d ? `${formatDistanceToNowStrict(d)} ago` : '—';
}

/** ISO date string (yyyy-MM-dd) for today in local time */
export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

/** Initials from a full name, max 2 chars */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

/** Mask a phone number for display: 98XXXXXX10 */
export function maskPhone(phone: string): string {
  if (phone.length < 6) return phone;
  return `${phone.slice(0, 2)}${'X'.repeat(phone.length - 4)}${phone.slice(-2)}`;
}

/** Turn a label into a URL-safe slug */
export function slugify(label: string): string {
  return label
    .toLowerCase()
    .replace(/&/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
