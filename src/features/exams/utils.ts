import type { Exam, StudentResult } from '@/features/exams/types';

/** Lifecycle order used to pick a sensible default exam on operational pages. */
const ACTIVE_PRIORITY: Exam['status'][] = ['Marks entry', 'In progress', 'Scheduled', 'Published'];

/** The exam that most needs attention right now: marks entry first, then anything not yet published. */
export function pickActiveExam(exams: Exam[] | undefined): Exam | undefined {
  if (!exams?.length) return undefined;
  for (const status of ACTIVE_PRIORITY) {
    const match = exams.find((e) => e.status === status);
    if (match) return match;
  }
  return exams[0];
}

/** Marks are read-only once an exam's results are out. */
export function isExamReadOnly(exam?: Exam) {
  return exam?.status === 'Published';
}

export function formatDateRange(start: string, end: string, fmt: (v: string) => string) {
  return start === end ? fmt(start) : `${fmt(start)} – ${fmt(end)}`;
}

export interface ResultsSummary {
  count: number;
  passCount: number;
  passPercent: number;
  averagePercent: number;
  toppers: StudentResult[];
}

export function summariseResults(results: StudentResult[]): ResultsSummary {
  const count = results.length;
  const passCount = results.filter((r) => r.passed).length;
  const averagePercent = count ? Math.round((results.reduce((a, r) => a + r.percent, 0) / count) * 10) / 10 : 0;
  const toppers = [...results].sort((a, b) => a.rank - b.rank || b.percent - a.percent).slice(0, 3);
  return { count, passCount, passPercent: count ? Math.round((passCount / count) * 100) : 0, averagePercent, toppers };
}

/** Subject column order for a results table: the first result's subject list, which every row shares. */
export function subjectColumns(results: StudentResult[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of results) {
    for (const s of r.subjects) {
      if (!seen.has(s.subjectId)) {
        seen.add(s.subjectId);
        out.push(s.subjectId);
      }
    }
  }
  return out;
}

export function marksLabel(marks: number | null, absent: boolean) {
  if (absent) return 'AB';
  return marks === null ? '—' : String(marks);
}
