import type { CommunicationRepository, SendMessageInput } from '@/features/communication/repository';
import { communicationStateSchema, type Complaint, type CommunicationState, type CommunicationStats, type MessageLog, type MessageTemplate, type Notice, type ParentAccountRow, type PtmEvent, type SchoolEvent, type Survey } from '@/features/communication/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { getSeed } from '@/mocks/seed';
import { currentActor } from '@/services/actor';
import { ConflictError, NotFoundError, ValidationError } from '@/services/errors';
import { addToCollection, patchInCollection, removeFromCollection, type CreateInput } from '@/services/local/crud';
import { academicsStore } from '@/services/local/local-academics-repository';
import { logAudit } from '@/services/local/local-audit-repository';
import { staffStore } from '@/services/local/local-staff-repository';
import { studentsStore } from '@/services/local/local-students-repository';
import { nowISO, type BaseEntity } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const communicationStore = createLocalStore<CommunicationState>({
  name: 'communication',
  version: 1,
  schema: communicationStateSchema,
  seed: () => getSeed().communication,
});

type Key = 'notices' | 'templates' | 'messages' | 'ptm' | 'events' | 'surveys' | 'complaints';
const add = <T extends BaseEntity>(key: Key, input: CreateInput<T>, prefix: string) => addToCollection<CommunicationState, T>(communicationStore, key, input, prefix);
const patch = <T extends BaseEntity>(key: Key, id: string, p: Partial<CreateInput<T>>, name: string) => patchInCollection<CommunicationState, T>(communicationStore, key, id, p, name);
const today = () => (import.meta.env.MODE === 'test' ? DEMO_TODAY_ISO : nowISO().slice(0, 10));
const hhmm = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

function resolveAudience(audience: string): number {
  const { students, guardians } = studentsStore.read();
  const active = students.filter((s) => s.status === 'Active');
  const staff = staffStore.read().staff.filter((s) => s.status === 'Active');
  if (audience === 'All') return active.length + staff.length;
  if (audience === 'Parents') return guardians.filter((g) => g.isPrimary && active.some((s) => s.id === g.studentIds[0])).length;
  if (audience === 'Students') return active.length;
  if (audience === 'Staff') return staff.length;
  if (audience.startsWith('class:')) return active.filter((s) => s.classId === audience.slice(6)).length;
  if (audience.startsWith('section:')) return active.filter((s) => s.sectionId === audience.slice(8)).length;
  return 0;
}

export class LocalCommunicationRepository implements CommunicationRepository {
  listNotices = async (filters: { status?: Notice['status']; search?: string } = {}) => {
    const q = filters.search?.toLowerCase().trim();
    return communicationStore
      .read()
      .notices.filter((n) => !filters.status || n.status === filters.status)
      .filter((n) => !q || `${n.title} ${n.body} ${n.category}`.toLowerCase().includes(q))
      .sort((a, b) => b.publishOn.localeCompare(a.publishOn));
  };
  async createNotice(input: Omit<CreateInput<Notice>, 'sentTo' | 'readCount' | 'createdBy' | 'status'> & { status?: Notice['status'] }) {
    const status = input.status ?? (input.publishOn > today() ? 'Scheduled' : 'Draft');
    const n = add<Notice>('notices', { ...input, status, sentTo: 0, readCount: 0, createdBy: currentActor().name }, 'nt');
    logAudit('Communication', 'Notice created', n.title);
    return n;
  }
  updateNotice = async (id: string, p: Partial<CreateInput<Notice>>) => patch<Notice>('notices', id, p, 'Notice');
  async publishNotice(id: string) {
    const n = communicationStore.read().notices.find((x) => x.id === id);
    if (!n) throw new NotFoundError('Notice', id);
    if (n.status === 'Published') throw new ConflictError('Already published');
    const sentTo = resolveAudience(n.audience);
    const u = patch<Notice>('notices', id, { status: 'Published', sentTo, publishOn: today() }, 'Notice');
    if (n.channels.includes('SMS')) communicationStore.update((s) => ({ ...s, credits: { ...s.credits, sms: Math.max(0, s.credits.sms - sentTo), smsUsedThisMonth: s.credits.smsUsedThisMonth + sentTo } }));
    communicationStore.update((s) => ({ ...s, messages: [{ id: `ml_${Date.now()}`, date: today(), time: hhmm(), templateName: `Notice: ${n.title}`, audience: n.audience, channel: n.channels[0] ?? 'App', recipients: sentTo, delivered: Math.round(sentTo * 0.97), failed: sentTo - Math.round(sentTo * 0.97), status: 'Sent', sentBy: currentActor().name, preview: n.body.slice(0, 80), createdAt: nowISO(), updatedAt: nowISO() }, ...s.messages] }));
    logAudit('Communication', 'Notice published', `${n.title} → ${sentTo} recipients`);
    return u;
  }
  removeNotice = async (id: string) => removeFromCollection(communicationStore, 'notices', id);

  listTemplates = async () => communicationStore.read().templates;
  async upsertTemplate(input: CreateInput<MessageTemplate> & { id?: string }) {
    const { id, ...rest } = input;
    return id ? patch<MessageTemplate>('templates', id, rest, 'Template') : add<MessageTemplate>('templates', rest, 'mt');
  }
  listMessages = async () => communicationStore.read().messages.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  audienceSize = async (audience: string) => resolveAudience(audience);
  async sendMessage(input: SendMessageInput) {
    const s = communicationStore.read();
    const recipients = resolveAudience(input.audience);
    if (recipients === 0) throw new ValidationError('No recipients match this audience');
    if (!input.body.trim()) throw new ValidationError('Message body is required');
    const tpl = input.templateId ? s.templates.find((t) => t.id === input.templateId) : undefined;
    if (input.channel === 'SMS' && tpl && !tpl.dltApproved) throw new ConflictError('This SMS template is not DLT-approved yet');
    if (input.channel === 'SMS' && s.credits.sms < recipients) throw new ConflictError(`Not enough SMS credits (${s.credits.sms} left, ${recipients} needed)`);
    const failed = Math.round(recipients * 0.03);
    const log = add<MessageLog>('messages', { date: today(), time: hhmm(), templateName: tpl?.name ?? 'Custom message', audience: input.audience, channel: input.channel, recipients, delivered: recipients - failed, failed, status: failed ? 'Partially delivered' : 'Sent', sentBy: currentActor().name, preview: input.body.slice(0, 80) }, 'ml');
    if (input.channel === 'SMS') communicationStore.update((st) => ({ ...st, credits: { ...st.credits, sms: st.credits.sms - recipients, smsUsedThisMonth: st.credits.smsUsedThisMonth + recipients } }));
    if (input.channel === 'WhatsApp') communicationStore.update((st) => ({ ...st, credits: { ...st.credits, whatsapp: Math.max(0, st.credits.whatsapp - recipients) } }));
    logAudit('Communication', 'Message sent (simulated gateway)', `${input.channel} → ${recipients} · ${log.templateName}`);
    return log;
  }
  credits = async () => communicationStore.read().credits;
  async topUpCredits(sms: number) {
    const s = communicationStore.update((st) => ({ ...st, credits: { ...st.credits, sms: st.credits.sms + sms } }));
    logAudit('Communication', 'SMS credits topped up (simulated)', `+${sms}`);
    return s.credits;
  }

  listPtm = async () => communicationStore.read().ptm.sort((a, b) => a.date.localeCompare(b.date));
  async createPtm(input: { title: string; date: string; classIds: string[]; slotMins: number; start: string; end: string; teacherIds: string[] }) {
    const bookings: PtmEvent['bookings'] = [];
    const [sh, sm] = input.start.split(':').map(Number);
    const [eh, em] = input.end.split(':').map(Number);
    for (let t = sh! * 60 + sm!; t + input.slotMins <= eh! * 60 + em!; t += input.slotMins) {
      const time = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
      for (const teacherId of input.teacherIds) bookings.push({ time, teacherId, status: 'Open' });
    }
    const p = add<PtmEvent>('ptm', { ...input, bookings, status: 'Scheduled' }, 'ptm');
    logAudit('Communication', 'PTM scheduled', `${p.title} · ${bookings.length} slots`);
    return p;
  }
  async bookSlot(ptmId: string, time: string, teacherId: string, studentId: string, guardianName: string) {
    const p = communicationStore.read().ptm.find((x) => x.id === ptmId);
    if (!p) throw new NotFoundError('PTM', ptmId);
    const slot = p.bookings.find((b) => b.time === time && b.teacherId === teacherId);
    if (!slot) throw new NotFoundError('Slot', time);
    if (slot.status !== 'Open') throw new ConflictError('That slot is already booked');
    return patch<PtmEvent>('ptm', ptmId, { bookings: p.bookings.map((b) => (b === slot ? { ...b, studentId, guardianName, status: 'Booked' } : b)) }, 'PTM');
  }
  async markSlot(ptmId: string, time: string, teacherId: string, status: 'Attended' | 'No-show') {
    const p = communicationStore.read().ptm.find((x) => x.id === ptmId);
    if (!p) throw new NotFoundError('PTM', ptmId);
    return patch<PtmEvent>('ptm', ptmId, { bookings: p.bookings.map((b) => (b.time === time && b.teacherId === teacherId ? { ...b, status } : b)) }, 'PTM');
  }

  listEvents = async () => communicationStore.read().events.sort((a, b) => a.date.localeCompare(b.date));
  async upsertEvent(input: CreateInput<SchoolEvent> & { id?: string }) {
    const { id, ...rest } = input;
    return id ? patch<SchoolEvent>('events', id, rest, 'Event') : add<SchoolEvent>('events', rest, 'ev');
  }
  removeEvent = async (id: string) => removeFromCollection(communicationStore, 'events', id);

  listSurveys = async () => communicationStore.read().surveys;
  createSurvey = async (input: Pick<Survey, 'title' | 'audience' | 'questions'>) => add<Survey>('surveys', { ...input, sent: 0, responses: 0, status: 'Draft' }, 'sv');
  async sendSurvey(id: string) {
    const sv = communicationStore.read().surveys.find((x) => x.id === id);
    if (!sv) throw new NotFoundError('Survey', id);
    const sent = resolveAudience(sv.audience);
    const u = patch<Survey>('surveys', id, { status: 'Active', sentOn: today(), sent, responses: Math.round(sent * 0.12), avgRating: 4.1 }, 'Survey');
    logAudit('Communication', 'Survey sent', `${sv.title} → ${sent}`);
    return u;
  }
  closeSurvey = async (id: string) => patch<Survey>('surveys', id, { status: 'Closed' }, 'Survey');

  listComplaints = async (filters: { status?: Complaint['status']; category?: Complaint['category']; search?: string } = {}) => {
    const q = filters.search?.toLowerCase().trim();
    return communicationStore
      .read()
      .complaints.filter((c) => !filters.status || c.status === filters.status)
      .filter((c) => !filters.category || c.category === filters.category)
      .filter((c) => !q || `${c.ticketNo} ${c.parentName} ${c.subject}`.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date));
  };
  async createComplaint(input: Omit<CreateInput<Complaint>, 'ticketNo' | 'status' | 'slaDays' | 'date'>) {
    const s = communicationStore.read();
    const n = s.complaintCounter;
    communicationStore.write({ ...s, complaintCounter: n + 1 });
    const sla = input.category === 'Behaviour' || input.category === 'Transport' ? 2 : input.category === 'Fees' ? 5 : 3;
    const c = add<Complaint>('complaints', { ...input, ticketNo: `CMP-${String(n).padStart(4, '0')}`, status: 'Open', slaDays: sla, date: today() }, 'cp');
    logAudit('Communication', 'Complaint logged', `${c.ticketNo} · ${c.subject}`);
    return c;
  }
  assignComplaint = async (id: string, assignedTo: string) => patch<Complaint>('complaints', id, { assignedTo, status: 'In progress' }, 'Complaint');
  resolveComplaint = async (id: string, resolution: string) => {
    const c = patch<Complaint>('complaints', id, { status: 'Resolved', resolution, resolvedOn: today() }, 'Complaint');
    logAudit('Communication', 'Complaint resolved', c.ticketNo);
    return c;
  };
  escalateComplaint = async (id: string) => patch<Complaint>('complaints', id, { status: 'Escalated', assignedTo: 'Dr. Anita Sharma' }, 'Complaint');

  async parentAccounts(filters: { search?: string; status?: 'active' | 'inactive' | 'never' | 'no-consent' } = {}) {
    const { students, guardians } = studentsStore.read();
    const ac = academicsStore.read();
    const q = filters.search?.toLowerCase().trim();
    const cutoff = (() => {
      const d = new Date(today() + 'T00:00:00');
      d.setDate(d.getDate() - 7);
      return d.toISOString().slice(0, 10);
    })();
    const rows: ParentAccountRow[] = [];
    for (const g of guardians) {
      const st = students.find((s) => s.id === g.studentIds[0]);
      if (!st || st.status !== 'Active') continue;
      const sec = ac.sections.find((x) => x.id === st.sectionId);
      rows.push({ guardianId: g.id, name: g.name, relation: g.relation, mobile: g.mobile, studentId: st.id, studentName: st.name, classLabel: `${ac.classes.find((c) => c.id === st.classId)?.name ?? ''}-${sec?.name ?? ''}`, appInstalled: g.appInstalled, consentGiven: g.consentGiven, lastLogin: g.lastLogin, isPrimary: g.isPrimary });
    }
    return rows
      .filter((r) => {
        if (filters.status === 'active') return r.appInstalled && !!r.lastLogin && r.lastLogin >= cutoff;
        if (filters.status === 'inactive') return r.appInstalled && (!r.lastLogin || r.lastLogin < cutoff);
        if (filters.status === 'never') return !r.appInstalled;
        if (filters.status === 'no-consent') return !r.consentGiven;
        return true;
      })
      .filter((r) => !q || `${r.name} ${r.mobile} ${r.studentName}`.toLowerCase().includes(q));
  }
  async resendLogin(guardianId: string) {
    const g = studentsStore.read().guardians.find((x) => x.id === guardianId);
    logAudit('Communication', 'Login SMS re-sent (simulated)', g?.name ?? guardianId);
  }
  async recordConsent(guardianId: string, given: boolean) {
    studentsStore.update((s) => ({ ...s, guardians: s.guardians.map((g) => (g.id === guardianId ? { ...g, consentGiven: given, updatedAt: nowISO() } : g)) }));
    logAudit('Privacy', given ? 'DPDP consent recorded' : 'DPDP consent withdrawn', guardianId, true);
  }

  async stats(): Promise<CommunicationStats> {
    const s = communicationStore.read();
    const t = today();
    const month = t.slice(0, 7);
    const weekAgo = (() => {
      const d = new Date(t + 'T00:00:00');
      d.setDate(d.getDate() - 7);
      return d.toISOString().slice(0, 10);
    })();
    const msgs = s.messages.filter((m) => m.date.startsWith(month));
    const sent = msgs.reduce((a, m) => a + m.recipients, 0);
    const delivered = msgs.reduce((a, m) => a + m.delivered, 0);
    const { guardians } = studentsStore.read();
    const primary = guardians.filter((g) => g.isPrimary);
    const published = s.notices.filter((n) => n.status === 'Published' && n.sentTo > 0);
    const byChannel = new Map<string, { sent: number; delivered: number }>();
    for (const m of s.messages) {
      const a = byChannel.get(m.channel) ?? { sent: 0, delivered: 0 };
      a.sent += m.recipients;
      a.delivered += m.delivered;
      byChannel.set(m.channel, a);
    }
    const byCat = new Map<string, { read: number; sent: number }>();
    for (const n of published) {
      const a = byCat.get(n.category) ?? { read: 0, sent: 0 };
      a.read += n.readCount;
      a.sent += n.sentTo;
      byCat.set(n.category, a);
    }
    const resolved = s.complaints.filter((c) => c.resolvedOn);
    const avgResponse = resolved.length ? resolved.reduce((a, c) => a + Math.round((new Date(c.resolvedOn!).getTime() - new Date(c.date).getTime()) / 86400000), 0) / resolved.length : 0;
    const ptmSlots = s.ptm.flatMap((p) => p.bookings);
    return {
      messagesThisMonth: sent,
      deliveryRate: sent ? Math.round((delivered / sent) * 100) : 0,
      appAdoption: primary.length ? Math.round((primary.filter((g) => g.appInstalled).length / primary.length) * 100) : 0,
      readRate: published.length ? Math.round((published.reduce((a, n) => a + n.readCount, 0) / published.reduce((a, n) => a + n.sentTo, 0)) * 100) : 0,
      smsCredits: s.credits.sms,
      noticesThisWeek: s.notices.filter((n) => n.status === 'Published' && n.publishOn >= weekAgo).length,
      openComplaints: s.complaints.filter((c) => c.status !== 'Resolved').length,
      avgResponseDays: Math.round(avgResponse * 10) / 10,
      ptmBookedPercent: ptmSlots.length ? Math.round((ptmSlots.filter((b) => b.status !== 'Open').length / ptmSlots.length) * 100) : 0,
      byChannel: [...byChannel.entries()].map(([channel, v]) => ({ channel, ...v })),
      readRateByCategory: [...byCat.entries()].map(([category, v]) => ({ category, rate: v.sent ? Math.round((v.read / v.sent) * 100) : 0 })),
      consentCoverage: primary.length ? Math.round((primary.filter((g) => g.consentGiven).length / primary.length) * 100) : 0,
    };
  }
}
