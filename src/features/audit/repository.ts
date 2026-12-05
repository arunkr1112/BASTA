import type { AuditEvent } from '@/features/audit/types';

export interface AuditFilters {
  search?: string;
  module?: string;
  sensitiveOnly?: boolean;
  from?: string;
  to?: string;
}

export interface AuditRepository {
  list(filters?: AuditFilters): Promise<AuditEvent[]>;
  log(input: { module: string; action: string; detail: string; sensitive?: boolean }): Promise<AuditEvent>;
  modules(): Promise<string[]>;
}
