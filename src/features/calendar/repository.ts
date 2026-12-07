import type { BlockType, CalendarBlock } from '@/features/calendar/types';

export interface CalendarBlockFilters {
  from?: string;
  to?: string;
  personId?: string;
}

export interface CreateCalendarBlockInput {
  title: string;
  date: string;
  start: string;
  end: string;
  type: BlockType;
  personId?: string;
  details?: string;
}

/**
 * Data access for user-created calendar blocks (leave/class/event/task/other).
 * Everything else shown on the calendar (timetable, attendance, school events,
 * transport trips) is read directly from its own feature's hooks and merged
 * client-side — see `useCalendarEvents`.
 */
export interface CalendarRepository {
  listBlocks(filters?: CalendarBlockFilters): Promise<CalendarBlock[]>;
  createBlock(input: CreateCalendarBlockInput): Promise<CalendarBlock>;
  removeBlock(id: string): Promise<void>;
}
