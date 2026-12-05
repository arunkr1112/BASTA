import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const auditEventSchema = baseEntitySchema.extend({
  at: z.string(),
  actor: z.string(),
  role: z.string(),
  module: z.string(),
  action: z.string(),
  detail: z.string(),
  sensitive: z.boolean(),
});
export type AuditEvent = z.infer<typeof auditEventSchema>;

export const auditStateSchema = z.object({ events: z.array(auditEventSchema) });
export type AuditState = z.infer<typeof auditStateSchema>;
