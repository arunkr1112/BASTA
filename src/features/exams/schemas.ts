import { z } from 'zod';

import { DEMO_TODAY_ISO } from '@/mocks/rng';

const requiredNumber = (label: string) => z.number({ error: `Enter ${label}` });

export const examFormSchema = z
  .object({
    name: z.string().min(2, 'Enter the exam name'),
    termId: z.string().min(1, 'Select a term'),
    weightage: requiredNumber('the weightage').min(0, 'Weightage cannot be negative').max(100, 'Weightage cannot exceed 100%'),
    maxMarks: requiredNumber('the maximum marks').int('Use whole marks').min(1, 'Maximum marks must be at least 1').max(1000, 'Maximum marks cannot exceed 1000'),
    classIds: z.array(z.string()).min(1, 'Select at least one class'),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
  })
  .refine((v) => !v.startDate || !v.endDate || v.endDate >= v.startDate, { message: 'End date must be on or after the start date', path: ['endDate'] });

export type ExamFormValues = z.infer<typeof examFormSchema>;

export const emptyExamForm: ExamFormValues = {
  name: '',
  termId: '',
  weightage: 10,
  maxMarks: 100,
  classIds: [],
  startDate: DEMO_TODAY_ISO,
  endDate: DEMO_TODAY_ISO,
};

export const gradeBandFormSchema = z.object({
  grade: z.string().trim().min(1, 'Grade label is required').max(4, 'Keep the label short'),
  min: requiredNumber('a minimum').int('Use whole percentages').min(0).max(100),
  max: requiredNumber('a maximum').int('Use whole percentages').min(0).max(100),
  description: z.string().trim().max(40, 'Keep the description short'),
  points: requiredNumber('grade points').min(0, 'Points cannot be negative').max(10, 'Points cannot exceed 10'),
});

export type GradeBandFormValues = z.infer<typeof gradeBandFormSchema>;

/**
 * Checks that bands are well-formed, do not overlap and together cover 0–100.
 * Returns human-readable problems; an empty list means the scale is valid.
 */
export function validateGradeBands(bands: GradeBandFormValues[]): string[] {
  const issues: string[] = [];
  if (bands.length === 0) return ['Add at least one grade band.'];
  const labels = new Set<string>();
  for (const b of bands) {
    const key = b.grade.trim().toUpperCase();
    if (key && labels.has(key)) issues.push(`Grade "${b.grade}" is used more than once.`);
    labels.add(key);
    if (Number.isFinite(b.min) && Number.isFinite(b.max) && b.min > b.max) issues.push(`Grade "${b.grade || '?'}": minimum (${b.min}) is above its maximum (${b.max}).`);
  }
  const usable = bands.filter((b) => Number.isFinite(b.min) && Number.isFinite(b.max) && b.min <= b.max);
  const sorted = [...usable].sort((a, b) => a.min - b.min);
  if (sorted.length && sorted[0].min !== 0) issues.push(`The scale must start at 0% (currently starts at ${sorted[0].min}%).`);
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const cur = sorted[i];
    if (cur.min <= prev.max) issues.push(`Grades "${prev.grade}" and "${cur.grade}" overlap (${cur.min}–${prev.max}%).`);
    else if (cur.min > prev.max + 1) issues.push(`Gap between "${prev.grade}" and "${cur.grade}": ${prev.max + 1}–${cur.min - 1}% has no grade.`);
  }
  const last = sorted[sorted.length - 1];
  if (last && last.max !== 100) issues.push(`The scale must end at 100% (currently ends at ${last.max}%).`);
  return issues;
}

export const gradeScaleFormSchema = z.object({ bands: z.array(gradeBandFormSchema).min(1, 'Add at least one grade band') }).superRefine((v, ctx) => {
  for (const message of validateGradeBands(v.bands)) ctx.addIssue({ code: 'custom', message, path: ['bands'] });
});

export type GradeScaleFormValues = z.infer<typeof gradeScaleFormSchema>;

export const reevaluationRequestSchema = z.object({
  examId: z.string().min(1, 'Select an exam'),
  studentId: z.string().min(1, 'Pick a student'),
  subjectId: z.string().min(1, 'Select a subject'),
  reason: z.string().trim().min(10, 'Describe the reason in at least 10 characters').max(300, 'Keep the reason under 300 characters'),
});

export type ReevaluationRequestValues = z.infer<typeof reevaluationRequestSchema>;

export const emptyReevaluationRequest: ReevaluationRequestValues = { examId: '', studentId: '', subjectId: '', reason: '' };

export const resolveReevaluationSchema = (maxMarks: number) =>
  z
    .object({
      status: z.enum(['Resolved', 'Rejected']),
      newMarks: z.number().nullable(),
    })
    .superRefine((v, ctx) => {
      if (v.status !== 'Resolved') return;
      if (v.newMarks === null || Number.isNaN(v.newMarks)) ctx.addIssue({ code: 'custom', message: 'Enter the revised marks', path: ['newMarks'] });
      else if (v.newMarks < 0 || v.newMarks > maxMarks) ctx.addIssue({ code: 'custom', message: `Marks must be between 0 and ${maxMarks}`, path: ['newMarks'] });
    });

export type ResolveReevaluationValues = { status: 'Resolved' | 'Rejected'; newMarks: number | null };
