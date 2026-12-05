/**
 * Small deterministic PRNG (mulberry32) so seed data is stable across reloads
 * and tests, while still looking varied.
 */
export function createRng(seed = 20260405) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)]!,
    chance: (p: number) => next() < p,
    shuffle: <T>(arr: readonly T[]): T[] => {
      const out = [...arr];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j]!, out[i]!];
      }
      return out;
    },
  };
}

export type Rng = ReturnType<typeof createRng>;

/** ISO date (yyyy-MM-dd) offset from a base date by `days`. */
export function isoDate(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** The "current" date for demo data. Fixed so dashboards look consistent. */
export const DEMO_TODAY = new Date('2026-12-05T09:00:00+05:30');
export const DEMO_TODAY_ISO = '2026-12-05';
export const ACADEMIC_YEAR = '2026-27';
export const SESSION_START_ISO = '2026-04-01';
