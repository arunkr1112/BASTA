import type { Backup, Billing, DataRequest, ImportJob, Integration, Invoice, RetentionRule, RolloverPreview, SettingsState, SupportTicket, UsageStats } from '@/features/settings/types';
import type { CreateInput } from '@/services/local/crud';

export interface SettingsRepository {
  listIntegrations(): Promise<Integration[]>;
  connectIntegration(key: string, config: Record<string, string>): Promise<Integration>;
  disconnectIntegration(key: string): Promise<Integration>;
  syncIntegration(key: string): Promise<Integration>;

  billing(): Promise<Billing>;
  usage(): Promise<UsageStats>;
  listInvoices(): Promise<Invoice[]>;
  payInvoice(id: string): Promise<Invoice>;
  toggleAddon(name: string, active: boolean): Promise<Billing>;

  listBackups(): Promise<Backup[]>;
  runBackup(): Promise<Backup>;

  listTickets(): Promise<SupportTicket[]>;
  createTicket(input: Pick<SupportTicket, 'subject' | 'description' | 'category' | 'priority'>): Promise<SupportTicket>;
  addTicketUpdate(id: string, text: string): Promise<SupportTicket>;
  closeTicket(id: string): Promise<SupportTicket>;

  listDataRequests(): Promise<DataRequest[]>;
  createDataRequest(input: Omit<CreateInput<DataRequest>, 'status' | 'date' | 'resolvedOn'>): Promise<DataRequest>;
  resolveDataRequest(id: string, status: 'Done' | 'Rejected', note?: string): Promise<DataRequest>;
  retention(): Promise<RetentionRule[]>;
  updateRetention(rules: RetentionRule[]): Promise<RetentionRule[]>;
  privacy(): Promise<SettingsState['privacy']>;
  updatePrivacy(patch: Partial<SettingsState['privacy']>): Promise<SettingsState['privacy']>;
  /** Simulated full export: logs and returns a file name. */
  exportAllData(): Promise<{ fileName: string; sizeMb: number }>;

  listImports(): Promise<ImportJob[]>;
  /** Simulated validation of an uploaded file (rows provided by the UI). */
  validateImport(input: { entity: ImportJob['entity']; fileName: string; rows: number }): Promise<ImportJob>;
  commitImport(id: string): Promise<ImportJob>;
  rollbackImport(id: string): Promise<ImportJob>;

  rolloverPreview(): Promise<RolloverPreview>;
  simulateRollover(): Promise<{ promoted: number; graduated: number }>;
}
