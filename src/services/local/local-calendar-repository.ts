import type { CalendarBlockFilters, CalendarRepository, CreateCalendarBlockInput } from '@/features/calendar/repository';
import { calendarStateSchema, type CalendarBlock, type CalendarState } from '@/features/calendar/types';
import { newId } from '@/lib/id';
import { currentActor } from '@/services/actor';
import { logAudit } from '@/services/local/local-audit-repository';
import { stamp } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

/**
 * Calendar blocks (leave/class/event/task/other) created from the MS-Teams-style
 * calendar's "New event/block" dialog. Unlike other local repositories this one
 * is not registered on `Repositories` (that shared file is out of scope for this
 * feature) — `calendarRepository` below is a ready-to-use singleton imported
 * directly by `src/features/calendar/hooks.ts`.
 */
export const calendarStore = createLocalStore<CalendarState>({
  name: 'calendar-blocks',
  version: 1,
  schema: calendarStateSchema,
  seed: () => ({ blocks: [] }),
});

export class LocalCalendarRepository implements CalendarRepository {
  async listBlocks(filters?: CalendarBlockFilters): Promise<CalendarBlock[]> {
    const { blocks } = calendarStore.read();
    return blocks
      .filter((b) => (!filters?.from || b.date >= filters.from) && (!filters?.to || b.date <= filters.to))
      .filter((b) => !filters?.personId || !b.personId || b.personId === filters.personId)
      .sort((a, b) => (a.date === b.date ? a.start.localeCompare(b.start) : a.date.localeCompare(b.date)));
  }

  async createBlock(input: CreateCalendarBlockInput): Promise<CalendarBlock> {
    const actor = currentActor();
    const entity = stamp({ ...input, createdBy: actor.id }, newId('cal')) as CalendarBlock;
    calendarStore.update((s) => ({ ...s, blocks: [...s.blocks, entity] }));
    logAudit('Calendar', 'Calendar block created', `${entity.title} · ${entity.date} ${entity.start}-${entity.end}`);
    return entity;
  }

  async removeBlock(id: string): Promise<void> {
    calendarStore.update((s) => ({ ...s, blocks: s.blocks.filter((b) => b.id !== id) }));
    logAudit('Calendar', 'Calendar block removed', id);
  }
}

export const calendarRepository: CalendarRepository = new LocalCalendarRepository();
