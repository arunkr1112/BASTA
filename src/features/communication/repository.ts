import type { Channel, Complaint, CommunicationStats, MessageLog, MessageTemplate, Notice, ParentAccountRow, PtmEvent, SchoolEvent, Survey } from '@/features/communication/types';
import type { CreateInput } from '@/services/local/crud';

export interface SendMessageInput {
  templateId?: string;
  body: string;
  audience: string;
  channel: Channel;
}

export interface CommunicationRepository {
  listNotices(filters?: { status?: Notice['status']; search?: string }): Promise<Notice[]>;
  createNotice(input: Omit<CreateInput<Notice>, 'sentTo' | 'readCount' | 'createdBy' | 'status'> & { status?: Notice['status'] }): Promise<Notice>;
  updateNotice(id: string, patch: Partial<CreateInput<Notice>>): Promise<Notice>;
  publishNotice(id: string): Promise<Notice>;
  removeNotice(id: string): Promise<void>;

  listTemplates(): Promise<MessageTemplate[]>;
  upsertTemplate(input: CreateInput<MessageTemplate> & { id?: string }): Promise<MessageTemplate>;
  listMessages(): Promise<MessageLog[]>;
  /** Simulated send: resolves the audience to recipient count, logs delivery and spends credits. */
  sendMessage(input: SendMessageInput): Promise<MessageLog>;
  audienceSize(audience: string): Promise<number>;
  credits(): Promise<{ sms: number; whatsapp: number; smsUsedThisMonth: number }>;
  topUpCredits(sms: number): Promise<{ sms: number; whatsapp: number; smsUsedThisMonth: number }>;

  listPtm(): Promise<PtmEvent[]>;
  createPtm(input: { title: string; date: string; classIds: string[]; slotMins: number; start: string; end: string; teacherIds: string[] }): Promise<PtmEvent>;
  bookSlot(ptmId: string, time: string, teacherId: string, studentId: string, guardianName: string): Promise<PtmEvent>;
  markSlot(ptmId: string, time: string, teacherId: string, status: 'Attended' | 'No-show'): Promise<PtmEvent>;

  listEvents(): Promise<SchoolEvent[]>;
  upsertEvent(input: CreateInput<SchoolEvent> & { id?: string }): Promise<SchoolEvent>;
  removeEvent(id: string): Promise<void>;

  listSurveys(): Promise<Survey[]>;
  createSurvey(input: Pick<Survey, 'title' | 'audience' | 'questions'>): Promise<Survey>;
  sendSurvey(id: string): Promise<Survey>;
  closeSurvey(id: string): Promise<Survey>;

  listComplaints(filters?: { status?: Complaint['status']; category?: Complaint['category']; search?: string }): Promise<Complaint[]>;
  createComplaint(input: Omit<CreateInput<Complaint>, 'ticketNo' | 'status' | 'slaDays' | 'date'>): Promise<Complaint>;
  assignComplaint(id: string, assignedTo: string): Promise<Complaint>;
  resolveComplaint(id: string, resolution: string): Promise<Complaint>;
  escalateComplaint(id: string): Promise<Complaint>;

  parentAccounts(filters?: { search?: string; status?: 'active' | 'inactive' | 'never' | 'no-consent' }): Promise<ParentAccountRow[]>;
  resendLogin(guardianId: string): Promise<void>;
  recordConsent(guardianId: string, given: boolean): Promise<void>;

  stats(): Promise<CommunicationStats>;
}
