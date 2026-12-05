import { useQuery } from '@tanstack/react-query';

import type { SendMessageInput } from '@/features/communication/repository';
import type { Complaint, MessageTemplate, Notice, SchoolEvent, Survey } from '@/features/communication/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useNotices(filters?: { status?: Notice['status']; search?: string }) {
  const repo = useRepo('communication');
  return useQuery({ queryKey: [...qk.communication.notices(), filters ?? {}], queryFn: () => repo.listNotices(filters) });
}
export function useTemplates() {
  const repo = useRepo('communication');
  return useQuery({ queryKey: ['communication', 'templates'], queryFn: () => repo.listTemplates() });
}
export function useMessageLogs() {
  const repo = useRepo('communication');
  return useQuery({ queryKey: qk.communication.messages(), queryFn: () => repo.listMessages() });
}
export function useCredits() {
  const repo = useRepo('communication');
  return useQuery({ queryKey: ['communication', 'credits'], queryFn: () => repo.credits() });
}
export function useAudienceSize(audience?: string) {
  const repo = useRepo('communication');
  return useQuery({ queryKey: ['communication', 'audience', audience ?? ''], queryFn: () => repo.audienceSize(audience!), enabled: !!audience });
}
export function usePtmEvents() {
  const repo = useRepo('communication');
  return useQuery({ queryKey: qk.communication.ptm(), queryFn: () => repo.listPtm() });
}
export function useSchoolEvents() {
  const repo = useRepo('communication');
  return useQuery({ queryKey: ['communication', 'events'], queryFn: () => repo.listEvents() });
}
export function useSurveys() {
  const repo = useRepo('communication');
  return useQuery({ queryKey: qk.communication.surveys(), queryFn: () => repo.listSurveys() });
}
export function useComplaints(filters?: { status?: Complaint['status']; category?: Complaint['category']; search?: string }) {
  const repo = useRepo('communication');
  return useQuery({ queryKey: [...qk.communication.complaints(), filters ?? {}], queryFn: () => repo.listComplaints(filters) });
}
export function useParentAccounts(filters?: { search?: string; status?: 'active' | 'inactive' | 'never' | 'no-consent' }) {
  const repo = useRepo('communication');
  return useQuery({ queryKey: ['communication', 'parents', filters ?? {}], queryFn: () => repo.parentAccounts(filters) });
}
export function useCommunicationStats() {
  const repo = useRepo('communication');
  return useQuery({ queryKey: ['communication', 'stats'], queryFn: () => repo.stats() });
}

export function useCommunicationMutations() {
  const repo = useRepo('communication');
  const inv = [qk.communication.all, qk.students.all, qk.audit.all];
  return {
    createNotice: useRepoMutation((i: Omit<CreateInput<Notice>, 'sentTo' | 'readCount' | 'createdBy' | 'status'> & { status?: Notice['status'] }) => repo.createNotice(i), { invalidate: inv, success: 'Notice saved' }),
    updateNotice: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Notice>> }) => repo.updateNotice(id, patch), { invalidate: inv, success: 'Notice updated' }),
    publishNotice: useRepoMutation((id: string) => repo.publishNotice(id), { invalidate: inv, success: (n) => `Published to ${n.sentTo} recipients` }),
    removeNotice: useRepoMutation((id: string) => repo.removeNotice(id), { invalidate: inv, success: 'Notice deleted' }),
    upsertTemplate: useRepoMutation((i: CreateInput<MessageTemplate> & { id?: string }) => repo.upsertTemplate(i), { invalidate: inv, success: 'Template saved' }),
    sendMessage: useRepoMutation((i: SendMessageInput) => repo.sendMessage(i), { invalidate: inv, success: (m) => `Sent to ${m.recipients} · ${m.delivered} delivered` }),
    topUpCredits: useRepoMutation((sms: number) => repo.topUpCredits(sms), { invalidate: inv, success: 'Credits added' }),
    createPtm: useRepoMutation((i: { title: string; date: string; classIds: string[]; slotMins: number; start: string; end: string; teacherIds: string[] }) => repo.createPtm(i), { invalidate: inv, success: 'PTM scheduled' }),
    bookSlot: useRepoMutation(({ ptmId, time, teacherId, studentId, guardianName }: { ptmId: string; time: string; teacherId: string; studentId: string; guardianName: string }) => repo.bookSlot(ptmId, time, teacherId, studentId, guardianName), { invalidate: inv, success: 'Slot booked' }),
    markSlot: useRepoMutation(({ ptmId, time, teacherId, status }: { ptmId: string; time: string; teacherId: string; status: 'Attended' | 'No-show' }) => repo.markSlot(ptmId, time, teacherId, status), { invalidate: inv, silent: true }),
    upsertEvent: useRepoMutation((i: CreateInput<SchoolEvent> & { id?: string }) => repo.upsertEvent(i), { invalidate: inv, success: 'Event saved' }),
    removeEvent: useRepoMutation((id: string) => repo.removeEvent(id), { invalidate: inv, success: 'Event removed' }),
    createSurvey: useRepoMutation((i: Pick<Survey, 'title' | 'audience' | 'questions'>) => repo.createSurvey(i), { invalidate: inv, success: 'Survey created' }),
    sendSurvey: useRepoMutation((id: string) => repo.sendSurvey(id), { invalidate: inv, success: (s) => `Survey sent to ${s.sent}` }),
    closeSurvey: useRepoMutation((id: string) => repo.closeSurvey(id), { invalidate: inv, success: 'Survey closed' }),
    createComplaint: useRepoMutation((i: Omit<CreateInput<Complaint>, 'ticketNo' | 'status' | 'slaDays' | 'date'>) => repo.createComplaint(i), { invalidate: inv, success: (c) => `${c.ticketNo} logged` }),
    assignComplaint: useRepoMutation(({ id, assignedTo }: { id: string; assignedTo: string }) => repo.assignComplaint(id, assignedTo), { invalidate: inv, success: 'Assigned' }),
    resolveComplaint: useRepoMutation(({ id, resolution }: { id: string; resolution: string }) => repo.resolveComplaint(id, resolution), { invalidate: inv, success: 'Resolved' }),
    escalateComplaint: useRepoMutation((id: string) => repo.escalateComplaint(id), { invalidate: inv, success: 'Escalated to the Principal' }),
    resendLogin: useRepoMutation((guardianId: string) => repo.resendLogin(guardianId), { invalidate: inv, success: 'Login SMS sent (simulated)' }),
    recordConsent: useRepoMutation(({ guardianId, given }: { guardianId: string; given: boolean }) => repo.recordConsent(guardianId, given), { invalidate: inv, success: 'Consent updated' }),
  };
}
