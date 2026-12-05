import { z } from 'zod';

import type { AttendanceRules } from '@/features/attendance/types';

const TIME_24H = /^([01]\d|2[0-3]):[0-5]\d$/;

export const attendanceRulesFormSchema = z
  .object({
    mode: z.enum(['Daily', 'Period-wise']),
    lateAfter: z.string().regex(TIME_24H, 'Enter a time as HH:MM'),
    halfDayAfter: z.string().regex(TIME_24H, 'Enter a time as HH:MM'),
    minimumPercent: z.coerce.number().int('Whole numbers only').min(1, 'At least 1%').max(100, 'At most 100%'),
    notifyParentsOnAbsence: z.boolean(),
    lockAfterDays: z.coerce.number().int('Whole numbers only').min(0, 'Cannot be negative').max(90, 'At most 90 days'),
  })
  .refine((v) => v.halfDayAfter > v.lateAfter, {
    message: 'Half-day cut-off must be later than the late cut-off',
    path: ['halfDayAfter'],
  });

export type AttendanceRulesFormValues = z.infer<typeof attendanceRulesFormSchema>;
/** RHF input shape: numeric fields arrive as strings from `<Input type="number">` before coercion. */
export type AttendanceRulesFormInput = z.input<typeof attendanceRulesFormSchema>;

export const emptyAttendanceRulesForm: AttendanceRulesFormInput = {
  mode: 'Daily',
  lateAfter: '08:15',
  halfDayAfter: '11:00',
  minimumPercent: 75,
  notifyParentsOnAbsence: true,
  lockAfterDays: 3,
};

export function rulesToForm(rules: AttendanceRules): AttendanceRulesFormInput {
  return {
    mode: rules.mode,
    lateAfter: rules.lateAfter,
    halfDayAfter: rules.halfDayAfter,
    minimumPercent: rules.minimumPercent,
    notifyParentsOnAbsence: rules.notifyParentsOnAbsence,
    lockAfterDays: rules.lockAfterDays,
  };
}
