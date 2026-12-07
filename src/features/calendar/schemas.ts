import { z } from 'zod';

import { BLOCK_TYPES } from '@/features/calendar/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

export { BLOCK_TYPES };

/** Who a new block targets. "me" resolves to the signed-in user's own record. */
export const PERSON_SCOPES = ['me', 'none', 'student', 'staff'] as const;
export type PersonScope = (typeof PERSON_SCOPES)[number];

const isoDate = (message: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, message);
const hhmm = (message: string) => z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, message);

export const newBlockFormSchema = z
  .object({
    title: z.string().trim().min(1, 'Enter a title').max(80, 'Keep the title under 80 characters'),
    date: isoDate('Pick a date'),
    start: hhmm('Pick a start time'),
    end: hhmm('Pick an end time'),
    type: z.enum(BLOCK_TYPES),
    personScope: z.enum(PERSON_SCOPES),
    personId: z.string().optional(),
    details: z.string().trim().max(300, 'Keep details under 300 characters').optional(),
  })
  .refine((v) => v.end > v.start, { message: 'End time must be after the start time', path: ['end'] })
  .refine((v) => v.personScope !== 'student' && v.personScope !== 'staff' ? true : !!v.personId, {
    message: 'Select a person',
    path: ['personId'],
  });
export type NewBlockFormValues = z.infer<typeof newBlockFormSchema>;

export function emptyNewBlockForm(date: string = DEMO_TODAY_ISO): NewBlockFormValues {
  return {
    title: '',
    date,
    start: '09:00',
    end: '10:00',
    type: 'event',
    personScope: 'me',
    personId: undefined,
    details: '',
  };
}
