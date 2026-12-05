import { z } from 'zod';

export const SCHEDULE_FREQUENCIES = ['Daily', 'Weekly', 'Monthly'] as const;
export const SCHEDULE_FORMATS = ['PDF', 'Excel', 'CSV'] as const;

export const scheduledReportFormSchema = z.object({
  reportId: z.string().min(1, 'Choose a report'),
  frequency: z.enum(SCHEDULE_FREQUENCIES),
  recipients: z
    .string()
    .min(1, 'Add at least one recipient email')
    .refine(
      (v) =>
        v
          .split(',')
          .map((e) => e.trim())
          .every((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)),
      'Enter one or more valid emails, separated by commas',
    ),
  format: z.enum(SCHEDULE_FORMATS),
  active: z.boolean(),
});
export type ScheduledReportFormValues = z.infer<typeof scheduledReportFormSchema>;

export const emptyScheduledReportForm: ScheduledReportFormValues = {
  reportId: '',
  frequency: 'Weekly',
  recipients: '',
  format: 'PDF',
  active: true,
};
