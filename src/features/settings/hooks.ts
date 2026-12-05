import { useQuery } from '@tanstack/react-query';

import type { DataRequest, ImportJob, RetentionRule, SettingsState, SupportTicket } from '@/features/settings/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useIntegrations() {
  const repo = useRepo('settings');
  return useQuery({ queryKey: qk.settings.integrations(), queryFn: () => repo.listIntegrations() });
}
export function useBilling() {
  const repo = useRepo('settings');
  return useQuery({ queryKey: qk.settings.billing(), queryFn: () => repo.billing() });
}
export function useUsage() {
  const repo = useRepo('settings');
  return useQuery({ queryKey: ['settings', 'usage'], queryFn: () => repo.usage() });
}
export function useInvoices() {
  const repo = useRepo('settings');
  return useQuery({ queryKey: ['settings', 'invoices'], queryFn: () => repo.listInvoices() });
}
export function useBackups() {
  const repo = useRepo('settings');
  return useQuery({ queryKey: qk.settings.backups(), queryFn: () => repo.listBackups() });
}
export function useTickets() {
  const repo = useRepo('settings');
  return useQuery({ queryKey: qk.settings.tickets(), queryFn: () => repo.listTickets() });
}
export function useDataRequests() {
  const repo = useRepo('settings');
  return useQuery({ queryKey: ['settings', 'data-requests'], queryFn: () => repo.listDataRequests() });
}
export function useRetention() {
  const repo = useRepo('settings');
  return useQuery({ queryKey: ['settings', 'retention'], queryFn: () => repo.retention() });
}
export function usePrivacy() {
  const repo = useRepo('settings');
  return useQuery({ queryKey: ['settings', 'privacy'], queryFn: () => repo.privacy() });
}
export function useImports() {
  const repo = useRepo('settings');
  return useQuery({ queryKey: ['settings', 'imports'], queryFn: () => repo.listImports() });
}
export function useRolloverPreview() {
  const repo = useRepo('settings');
  return useQuery({ queryKey: ['settings', 'rollover'], queryFn: () => repo.rolloverPreview() });
}

export function useSettingsMutations() {
  const repo = useRepo('settings');
  const inv = [qk.settings.all, ['settings'], qk.audit.all];
  return {
    connectIntegration: useRepoMutation(({ key, config }: { key: string; config: Record<string, string> }) => repo.connectIntegration(key, config), { invalidate: inv, success: (i) => `${i.name} connected (simulated)` }),
    disconnectIntegration: useRepoMutation((key: string) => repo.disconnectIntegration(key), { invalidate: inv, success: 'Disconnected' }),
    syncIntegration: useRepoMutation((key: string) => repo.syncIntegration(key), { invalidate: inv, success: 'Synced just now' }),
    payInvoice: useRepoMutation((id: string) => repo.payInvoice(id), { invalidate: inv, success: 'Invoice marked paid (simulated)' }),
    toggleAddon: useRepoMutation(({ name, active }: { name: string; active: boolean }) => repo.toggleAddon(name, active), { invalidate: inv, success: 'Plan updated' }),
    runBackup: useRepoMutation(() => repo.runBackup(), { invalidate: inv, success: (b) => `Backup completed · ${b.sizeMb} MB` }),
    createTicket: useRepoMutation((i: Pick<SupportTicket, 'subject' | 'description' | 'category' | 'priority'>) => repo.createTicket(i), { invalidate: inv, success: (t) => `${t.no} submitted` }),
    addTicketUpdate: useRepoMutation(({ id, text }: { id: string; text: string }) => repo.addTicketUpdate(id, text), { invalidate: inv, success: 'Reply added' }),
    closeTicket: useRepoMutation((id: string) => repo.closeTicket(id), { invalidate: inv, success: 'Ticket closed' }),
    createDataRequest: useRepoMutation((i: Omit<CreateInput<DataRequest>, 'status' | 'date' | 'resolvedOn'>) => repo.createDataRequest(i), { invalidate: inv, success: 'Request logged' }),
    resolveDataRequest: useRepoMutation(({ id, status, note }: { id: string; status: 'Done' | 'Rejected'; note?: string }) => repo.resolveDataRequest(id, status, note), { invalidate: inv, success: 'Request closed' }),
    updateRetention: useRepoMutation((rules: RetentionRule[]) => repo.updateRetention(rules), { invalidate: inv, success: 'Retention rules saved' }),
    updatePrivacy: useRepoMutation((p: Partial<SettingsState['privacy']>) => repo.updatePrivacy(p), { invalidate: inv, success: 'Privacy settings saved' }),
    exportAllData: useRepoMutation(() => repo.exportAllData(), { invalidate: inv, success: (r) => `${r.fileName} (${r.sizeMb} MB) ready — simulated` }),
    validateImport: useRepoMutation((i: { entity: ImportJob['entity']; fileName: string; rows: number }) => repo.validateImport(i), { invalidate: inv, success: (j) => `${j.valid} valid rows, ${j.invalid} errors` }),
    commitImport: useRepoMutation((id: string) => repo.commitImport(id), { invalidate: inv, success: 'Import committed (simulated)' }),
    rollbackImport: useRepoMutation((id: string) => repo.rollbackImport(id), { invalidate: inv, success: 'Import rolled back' }),
    simulateRollover: useRepoMutation(() => repo.simulateRollover(), { invalidate: inv, success: (r) => `Rollover simulated: ${r.promoted} promoted, ${r.graduated} graduated. No data was changed.` }),
  };
}
