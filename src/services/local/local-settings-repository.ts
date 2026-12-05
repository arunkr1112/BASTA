import type { SettingsRepository } from '@/features/settings/repository';
import { settingsStateSchema, type Backup, type DataRequest, type ImportJob, type Integration, type Invoice, type RetentionRule, type RolloverPreview, type SettingsState, type SupportTicket, type UsageStats } from '@/features/settings/types';
import { createRng, DEMO_TODAY_ISO } from '@/mocks/rng';
import { getSeed } from '@/mocks/seed';
import { currentActor } from '@/services/actor';
import { ConflictError, NotFoundError } from '@/services/errors';
import { addToCollection, patchInCollection, type CreateInput } from '@/services/local/crud';
import { academicsStore } from '@/services/local/local-academics-repository';
import { logAudit } from '@/services/local/local-audit-repository';
import { examsStore } from '@/services/local/local-exams-repository';
import { feesStore } from '@/services/local/local-fees-repository';
import { schoolStore } from '@/services/local/local-school-repository';
import { staffStore } from '@/services/local/local-staff-repository';
import { studentsStore } from '@/services/local/local-students-repository';
import { communicationStore } from '@/services/local/local-communication-repository';
import { nowISO, type BaseEntity } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const settingsStore = createLocalStore<SettingsState>({
  name: 'settings',
  version: 1,
  schema: settingsStateSchema,
  seed: () => getSeed().settings,
});

type Key = 'integrations' | 'invoices' | 'backups' | 'tickets' | 'dataRequests' | 'imports';
const add = <T extends BaseEntity>(key: Key, input: CreateInput<T>, prefix: string) => addToCollection<SettingsState, T>(settingsStore, key, input, prefix);
const patch = <T extends BaseEntity>(key: Key, id: string, p: Partial<CreateInput<T>>, name: string) => patchInCollection<SettingsState, T>(settingsStore, key, id, p, name);
const today = () => (import.meta.env.MODE === 'test' ? DEMO_TODAY_ISO : nowISO().slice(0, 10));

export class LocalSettingsRepository implements SettingsRepository {
  listIntegrations = async () => settingsStore.read().integrations;
  private byKey(key: string) {
    const i = settingsStore.read().integrations.find((x) => x.key === key);
    if (!i) throw new NotFoundError('Integration', key);
    return i;
  }
  async connectIntegration(key: string, config: Record<string, string>) {
    const i = this.byKey(key);
    const masked = Object.fromEntries(Object.entries(config).map(([k, v]) => [k, v.length > 4 ? `${'•'.repeat(Math.max(4, v.length - 4))}${v.slice(-4)}` : v]));
    const u = patch<Integration>('integrations', i.id, { status: 'Connected', lastSyncAt: nowISO(), config: { ...i.config, ...masked } }, 'Integration');
    logAudit('Settings', 'Integration connected (simulated)', u.name, true);
    return u;
  }
  async disconnectIntegration(key: string) {
    const i = this.byKey(key);
    const u = patch<Integration>('integrations', i.id, { status: 'Not connected', lastSyncAt: undefined }, 'Integration');
    logAudit('Settings', 'Integration disconnected', u.name, true);
    return u;
  }
  async syncIntegration(key: string) {
    const i = this.byKey(key);
    if (i.status === 'Not connected') throw new ConflictError('Connect the integration first');
    return patch<Integration>('integrations', i.id, { status: 'Connected', lastSyncAt: nowISO() }, 'Integration');
  }

  billing = async () => settingsStore.read().billing;
  async usage(): Promise<UsageStats> {
    return {
      students: studentsStore.read().students.filter((s) => s.status === 'Active').length,
      staff: staffStore.read().staff.filter((s) => s.status === 'Active').length,
      branches: schoolStore.read().branches.length,
      smsUsed: communicationStore.read().credits.smsUsedThisMonth,
    };
  }
  listInvoices = async () => settingsStore.read().invoices.sort((a, b) => b.date.localeCompare(a.date));
  payInvoice = async (id: string) => {
    const u = patch<Invoice>('invoices', id, { status: 'Paid', paidOn: today() }, 'Invoice');
    logAudit('Billing', 'Invoice paid (simulated)', u.no);
    return u;
  };
  async toggleAddon(name: string, active: boolean) {
    const s = settingsStore.update((st) => ({ ...st, billing: { ...st.billing, addons: st.billing.addons.map((a) => (a.name === name ? { ...a, active } : a)) } }));
    logAudit('Billing', active ? 'Add-on enabled' : 'Add-on disabled', name);
    return s.billing;
  }

  listBackups = async () => settingsStore.read().backups.sort((a, b) => b.at.localeCompare(a.at));
  async runBackup() {
    let total = 0;
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i)!;
      if (k.startsWith('vidyalaya.')) total += (window.localStorage.getItem(k) ?? '').length;
    }
    const b = add<Backup>('backups', { at: nowISO(), type: 'Manual', sizeMb: Math.round((total / 1024 / 1024) * 10) / 10 + 184, status: 'Successful', note: `Started by ${currentActor().name}` }, 'bk');
    logAudit('Backup', 'Manual backup completed', `${b.sizeMb} MB`);
    return b;
  }

  listTickets = async () => settingsStore.read().tickets.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  async createTicket(input: Pick<SupportTicket, 'subject' | 'description' | 'category' | 'priority'>) {
    const s = settingsStore.read();
    const n = s.counters.ticket;
    settingsStore.write({ ...s, counters: { ticket: n + 1 } });
    const t = add<SupportTicket>('tickets', { ...input, no: `TKT-${String(n).padStart(4, '0')}`, status: 'Open', updates: [{ at: nowISO(), by: currentActor().name, text: input.description ?? 'Ticket raised' }] }, 'tk');
    logAudit('Support', 'Ticket raised', `${t.no} · ${t.subject}`);
    return t;
  }
  async addTicketUpdate(id: string, text: string) {
    const t = settingsStore.read().tickets.find((x) => x.id === id);
    if (!t) throw new NotFoundError('Ticket', id);
    return patch<SupportTicket>('tickets', id, { status: 'In progress', updates: [...t.updates, { at: nowISO(), by: currentActor().name, text }] }, 'Ticket');
  }
  closeTicket = async (id: string) => patch<SupportTicket>('tickets', id, { status: 'Resolved' }, 'Ticket');

  listDataRequests = async () => settingsStore.read().dataRequests.sort((a, b) => b.date.localeCompare(a.date));
  async createDataRequest(input: Omit<CreateInput<DataRequest>, 'status' | 'date' | 'resolvedOn'>) {
    const r = add<DataRequest>('dataRequests', { ...input, status: 'Open', date: today() }, 'drq');
    logAudit('Privacy', 'Data request logged', `${r.type} · ${r.subject}`, true);
    return r;
  }
  async resolveDataRequest(id: string, status: 'Done' | 'Rejected', note?: string) {
    const r = patch<DataRequest>('dataRequests', id, { status, note, resolvedOn: today() }, 'Data request');
    logAudit('Privacy', `Data request ${status.toLowerCase()}`, `${r.type} · ${r.subject}`, true);
    return r;
  }
  retention = async () => settingsStore.read().retention;
  async updateRetention(rules: RetentionRule[]) {
    settingsStore.update((s) => ({ ...s, retention: rules }));
    logAudit('Privacy', 'Retention rules updated', `${rules.length} rules`, true);
    return rules;
  }
  privacy = async () => settingsStore.read().privacy;
  async updatePrivacy(p: Partial<SettingsState['privacy']>) {
    const s = settingsStore.update((st) => ({ ...st, privacy: { ...st.privacy, ...p } }));
    logAudit('Privacy', 'Privacy settings updated', Object.keys(p).join(', '), true);
    return s.privacy;
  }
  async exportAllData() {
    const fileName = `vidyalaya-export-${today()}.zip`;
    logAudit('Privacy', 'Full data export generated (simulated)', fileName, true);
    return { fileName, sizeMb: 42 };
  }

  listImports = async () => settingsStore.read().imports.sort((a, b) => b.date.localeCompare(a.date));
  async validateImport(input: { entity: ImportJob['entity']; fileName: string; rows: number }) {
    const rng = createRng(input.rows + input.fileName.length);
    const invalid = input.rows > 5 ? rng.int(0, Math.max(1, Math.round(input.rows * 0.05))) : 0;
    const errors = Array.from({ length: invalid }, (_, i) => {
      const row = rng.int(2, input.rows + 1);
      const msgs = ['mobile number must be 10 digits', 'date of birth is not in dd/mm/yyyy format', 'class not found', 'duplicate admission number', 'required field "name" is empty'];
      return `Row ${row + i}: ${msgs[rng.int(0, msgs.length - 1)]}`;
    });
    const job = add<ImportJob>('imports', { ...input, valid: input.rows - invalid, invalid, errors, status: 'Validated', date: today(), by: currentActor().name }, 'imp');
    logAudit('Data Import', 'File validated', `${input.fileName} · ${job.valid} valid, ${invalid} errors`);
    return job;
  }
  async commitImport(id: string) {
    const j = settingsStore.read().imports.find((x) => x.id === id);
    if (!j) throw new NotFoundError('Import', id);
    if (j.status !== 'Validated') throw new ConflictError('Only validated imports can be committed');
    const u = patch<ImportJob>('imports', id, { status: 'Committed' }, 'Import');
    logAudit('Data Import', 'Import committed (simulated)', `${u.fileName} · ${u.valid} rows`, true);
    return u;
  }
  rollbackImport = async (id: string) => {
    const u = patch<ImportJob>('imports', id, { status: 'Rolled back' }, 'Import');
    logAudit('Data Import', 'Import rolled back', u.fileName, true);
    return u;
  };

  async rolloverPreview(): Promise<RolloverPreview> {
    const school = schoolStore.read();
    const ac = academicsStore.read();
    const students = studentsStore.read().students.filter((s) => s.status === 'Active');
    const ordered = [...ac.classes].sort((a, b) => a.order - b.order);
    const classes = ordered.map((c, i) => ({ classId: c.id, className: c.name, students: students.filter((s) => s.classId === c.id).length, promoteTo: ordered[i + 1]?.name ?? null }));
    const last = ordered[ordered.length - 1];
    const graduating = last ? students.filter((s) => s.classId === last.id).length : 0;
    const dues = feesStore.read().ledger.filter((l) => l.status === 'Due' || l.status === 'Partial');
    const unpublished = examsStore.read().exams.filter((e) => e.status !== 'Published').length;
    const blockers: string[] = [];
    if (unpublished) blockers.push(`${unpublished} exam(s) not yet published`);
    if (dues.length) blockers.push(`${dues.length} fee lines still due (carry-forward will be created)`);
    const [y1] = school.academicYear.split('-');
    const toYear = `${Number(y1) + 1}-${String(Number(y1) + 2).slice(-2)}`;
    return { fromYear: school.academicYear, toYear, classes, graduating, openDues: dues.length, openDuesAmount: dues.reduce((a, l) => a + l.amount - l.concession + l.fine - l.paid, 0), unpublishedExams: unpublished, ready: unpublished === 0, blockers };
  }
  async simulateRollover() {
    const p = await this.rolloverPreview();
    logAudit('Settings', 'Year rollover simulated', `${p.fromYear} → ${p.toYear} · no data changed`, true);
    return { promoted: p.classes.reduce((a, c) => a + (c.promoteTo ? c.students : 0), 0), graduated: p.graduating };
  }
}
