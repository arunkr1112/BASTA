/**
 * Stable, URL-safe ID generation for demo data.
 * Uses crypto.randomUUID when available, falls back to a timestamp+random id.
 */
export function newId(prefix?: string): string {
  const raw =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix ? `${prefix}_${raw}` : raw;
}

/** Zero-padded sequential code, e.g. code('ADM', 12) -> ADM-0012 */
export function code(prefix: string, n: number, width = 4): string {
  return `${prefix}-${String(n).padStart(width, '0')}`;
}
