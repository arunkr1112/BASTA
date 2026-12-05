import { z } from 'zod';

import { COMPLAINT_CATEGORIES } from '@/features/communication/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

export const LEAVE_TYPES = ['Sick', 'Family function', 'Medical', 'Travel', 'Other'] as const;

export const leaveFormSchema = z
  .object({
    type: z.enum(LEAVE_TYPES),
    from: z.string().min(1, 'Select the first day'),
    to: z.string().min(1, 'Select the last day'),
    reason: z.string().min(5, 'Tell the class teacher why (at least 5 characters)'),
  })
  .refine((v) => v.to >= v.from, { message: 'Last day cannot be before the first day', path: ['to'] });
export type LeaveFormValues = z.infer<typeof leaveFormSchema>;

export const emptyLeaveForm: LeaveFormValues = {
  type: 'Sick',
  from: DEMO_TODAY_ISO,
  to: DEMO_TODAY_ISO,
  reason: '',
};

export const requestFormSchema = z.object({
  category: z.enum(COMPLAINT_CATEGORIES),
  subject: z.string().min(4, 'Give the request a short title'),
  description: z.string().min(10, 'Describe the issue in a few words (at least 10 characters)'),
});
export type RequestFormValues = z.infer<typeof requestFormSchema>;

export const emptyRequestForm: RequestFormValues = {
  category: 'Academic',
  subject: '',
  description: '',
};
