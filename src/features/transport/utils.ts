import type { Vehicle } from '@/features/transport/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

export const TRANSPORT_EYEBROW = 'Transport';

/** Whole days from `from` (default demo today) to `to`; negative when already past. */
export function daysUntil(to: string, from = DEMO_TODAY_ISO): number {
  const a = new Date(`${from}T00:00:00`).getTime();
  const b = new Date(`${to}T00:00:00`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.NaN;
  return Math.round((b - a) / 86_400_000);
}

export type ExpiryTone = 'expired' | 'critical' | 'soon' | 'ok';

/** Colour band for a document that expires in `daysLeft` days. */
export function expiryTone(daysLeft: number): ExpiryTone {
  if (Number.isNaN(daysLeft)) return 'ok';
  if (daysLeft < 0) return 'expired';
  if (daysLeft <= 30) return 'critical';
  if (daysLeft <= 90) return 'soon';
  return 'ok';
}

export const expiryToneClass: Record<ExpiryTone, string> = {
  expired: 'bg-red-soft text-destructive',
  critical: 'bg-red-soft text-destructive',
  soon: 'bg-amber-soft text-amber-ink',
  ok: 'bg-teal-soft text-teal-ink',
};

export function expiryLabel(daysLeft: number): string {
  if (Number.isNaN(daysLeft)) return '—';
  if (daysLeft < 0) return `Expired ${Math.abs(daysLeft)}d ago`;
  if (daysLeft === 0) return 'Expires today';
  return `${daysLeft}d left`;
}

export const VEHICLE_DOCUMENTS: { key: keyof Pick<Vehicle, 'insuranceExpiry' | 'fitnessExpiry' | 'pucExpiry' | 'permitExpiry'>; label: string }[] = [
  { key: 'insuranceExpiry', label: 'Insurance' },
  { key: 'fitnessExpiry', label: 'Fitness' },
  { key: 'pucExpiry', label: 'PUC' },
  { key: 'permitExpiry', label: 'Permit' },
];

/** Distance bands shown next to each fee slab. Slab → monthly fee lives in SLAB_FEE. */
export const SLAB_DISTANCE_BAND: Record<'Slab A' | 'Slab B' | 'Slab C', string> = {
  'Slab A': 'Up to 5 km from school',
  'Slab B': '5 – 10 km from school',
  'Slab C': 'Over 10 km from school',
};

export const chartTooltipStyle = {
  contentStyle: {
    background: 'var(--card)',
    border: '1px solid var(--color-line)',
    borderRadius: 10,
    fontSize: 12,
    color: 'var(--foreground)',
  },
  labelStyle: { color: 'var(--muted-foreground)', marginBottom: 2 },
  itemStyle: { color: 'var(--foreground)' },
  cursor: { fill: 'var(--color-paper-2)' },
};

export const AXIS_TICK = { fontSize: 11, fill: 'var(--muted-foreground)' } as const;

export function pluralise(n: number, singular: string, plural = `${singular}s`) {
  return `${n} ${n === 1 ? singular : plural}`;
}
