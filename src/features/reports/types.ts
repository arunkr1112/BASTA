import type { SCHEDULE_FORMATS, SCHEDULE_FREQUENCIES } from '@/features/reports/schemas';

/**
 * Scheduled reports are a demo surface only: this is local component state,
 * not backed by a repository. Nothing here persists across a page reload.
 */
export interface ScheduledReport {
  id: string;
  reportId: string;
  name: string;
  frequency: (typeof SCHEDULE_FREQUENCIES)[number];
  recipients: string[];
  format: (typeof SCHEDULE_FORMATS)[number];
  lastSent: string | null;
  active: boolean;
}
