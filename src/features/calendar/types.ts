import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

/** Kinds of entries that can appear on the calendar. */
export const CALENDAR_EVENT_TYPES = ['class', 'event', 'leave', 'task', 'cancelled', 'other'] as const;
export type CalendarEventType = (typeof CALENDAR_EVENT_TYPES)[number];

/** Attendance-style status shown as a colour dot on an event/cell. */
export const CALENDAR_EVENT_STATUSES = ['present', 'absent', 'leave', 'late', 'cancelled'] as const;
export type CalendarEventStatus = (typeof CALENDAR_EVENT_STATUSES)[number];

/**
 * A single entry on the calendar time grid. Produced either by aggregating other
 * features (timetable, attendance, leave, school events, transport) or by a
 * user-created block stored locally.
 */
export interface CalendarEvent {
  id: string;
  title: string;
  /** ISO date, yyyy-MM-dd */
  date: string;
  /** HH:mm, 24-hour */
  start: string;
  /** HH:mm, 24-hour */
  end: string;
  type: CalendarEventType;
  status?: CalendarEventStatus;
  subject?: string;
  personId?: string;
  details?: string;
  /** Rendered as a banner above the hour grid instead of a timed block. */
  allDay?: boolean;
  /** Set when this event is a user-created block, so it can be edited/removed. */
  blockId?: string;
}

interface ColorTokens {
  /** Small dot/indicator colour. */
  dot: string;
  /** Soft chip background. */
  bg: string;
  /** Chip text colour. */
  text: string;
  /** Chip border colour. */
  border: string;
}

/** Status colours — kept consistent everywhere a status dot/chip is shown. */
export const STATUS_COLORS: Record<CalendarEventStatus, ColorTokens> = {
  present: { dot: 'bg-teal', bg: 'bg-teal-soft', text: 'text-teal-ink', border: 'border-teal/30' },
  absent: { dot: 'bg-destructive', bg: 'bg-red-soft', text: 'text-destructive', border: 'border-destructive/30' },
  leave: { dot: 'bg-amber-ink', bg: 'bg-amber-soft', text: 'text-amber-ink', border: 'border-amber-ink/20' },
  late: { dot: 'bg-orange-2', bg: 'bg-orange/15', text: 'text-orange-2', border: 'border-orange/30' },
  cancelled: { dot: 'bg-ink-2', bg: 'bg-paper-2', text: 'text-ink-2 line-through', border: 'border-line' },
};

/** Fallback colours by event type, used when an event carries no status. */
export const EVENT_TYPE_COLORS: Record<CalendarEventType, ColorTokens> = {
  class: { dot: 'bg-navy', bg: 'bg-navy/10', text: 'text-navy', border: 'border-navy/20' },
  event: { dot: 'bg-orange-2', bg: 'bg-orange/20', text: 'text-ink', border: 'border-orange/30' },
  leave: { dot: 'bg-amber-ink', bg: 'bg-amber-soft', text: 'text-amber-ink', border: 'border-amber-ink/20' },
  task: { dot: 'bg-teal', bg: 'bg-teal-soft', text: 'text-teal-ink', border: 'border-teal/20' },
  cancelled: { dot: 'bg-ink-2', bg: 'bg-paper-2', text: 'text-ink-2 line-through', border: 'border-line' },
  other: { dot: 'bg-ink-2', bg: 'bg-secondary', text: 'text-secondary-foreground', border: 'border-line' },
};

/** Resolve the colour tokens to render for an event: status wins over type. */
export function colorsFor(event: Pick<CalendarEvent, 'type' | 'status'>): ColorTokens {
  if (event.status) return STATUS_COLORS[event.status];
  return EVENT_TYPE_COLORS[event.type];
}

export const STATUS_LABELS: Record<CalendarEventStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  leave: 'Leave',
  late: 'Late',
  cancelled: 'Cancelled',
};

export const EVENT_TYPE_LABELS: Record<CalendarEventType, string> = {
  class: 'Class',
  event: 'Event',
  leave: 'Leave',
  task: 'Task',
  cancelled: 'Cancelled',
  other: 'Other',
};

/** Types a "New block" can create; a plain class routine entry isn't user-created. */
export const BLOCK_TYPES = ['leave', 'class', 'event', 'task', 'other'] as const satisfies readonly CalendarEventType[];
export type BlockType = (typeof BLOCK_TYPES)[number];

/** Persisted shape of a user-created calendar block (localStorage). */
export const calendarBlockSchema = baseEntitySchema.extend({
  title: z.string().min(1),
  date: z.string(),
  start: z.string(),
  end: z.string(),
  type: z.enum(BLOCK_TYPES),
  /** Who the block is for; omitted means it applies to everyone (school-wide). */
  personId: z.string().optional(),
  details: z.string().optional(),
  createdBy: z.string().optional(),
});
export type CalendarBlock = z.infer<typeof calendarBlockSchema>;

export const calendarStateSchema = z.object({
  blocks: z.array(calendarBlockSchema),
});
export type CalendarState = z.infer<typeof calendarStateSchema>;
