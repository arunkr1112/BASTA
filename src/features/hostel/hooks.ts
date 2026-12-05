import { useQuery } from '@tanstack/react-query';

import type { HostelAllocation, HostelBlock, HostelPass, HostelRoom, HostelVisitor, MessAttendance, MessMenu, SpecialDiet } from '@/features/hostel/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useHostelBlocks() {
  const repo = useRepo('hostel');
  return useQuery({ queryKey: ['hostel', 'blocks'], queryFn: () => repo.listBlocks() });
}
export function useHostelRooms(blockId?: string) {
  const repo = useRepo('hostel');
  return useQuery({ queryKey: [...qk.hostel.rooms(), blockId ?? 'all'], queryFn: () => repo.listRooms(blockId) });
}
export function useHostelAllocations(filters?: { roomId?: string; blockId?: string; status?: HostelAllocation['status'] }) {
  const repo = useRepo('hostel');
  return useQuery({ queryKey: ['hostel', 'allocations', filters ?? {}], queryFn: () => repo.listAllocations(filters) });
}
export function useHostelPasses(filters?: { studentId?: string; status?: HostelPass['status'] }) {
  const repo = useRepo('hostel');
  return useQuery({ queryKey: [...qk.hostel.passes(), filters ?? {}], queryFn: () => repo.listPasses(filters) });
}
export function useHostelVisitors(date?: string) {
  const repo = useRepo('hostel');
  return useQuery({ queryKey: ['hostel', 'visitors', date ?? 'all'], queryFn: () => repo.listVisitors(date) });
}
export function useMessMenu() {
  const repo = useRepo('hostel');
  return useQuery({ queryKey: [...qk.hostel.mess(), 'menu'], queryFn: () => repo.menu() });
}
export function useMessAttendance(date: string) {
  const repo = useRepo('hostel');
  return useQuery({ queryKey: [...qk.hostel.mess(), 'attendance', date], queryFn: () => repo.messAttendance(date) });
}
export function useSpecialDiets() {
  const repo = useRepo('hostel');
  return useQuery({ queryKey: [...qk.hostel.mess(), 'diets'], queryFn: () => repo.listDiets() });
}
export function useHostelFees(filters?: { studentId?: string; unpaidOnly?: boolean }) {
  const repo = useRepo('hostel');
  return useQuery({ queryKey: ['hostel', 'fees', filters ?? {}], queryFn: () => repo.listFees(filters) });
}
export function useHostelStats() {
  const repo = useRepo('hostel');
  return useQuery({ queryKey: ['hostel', 'stats'], queryFn: () => repo.stats() });
}

export function useHostelMutations() {
  const repo = useRepo('hostel');
  const inv = [qk.hostel.all];
  return {
    upsertBlock: useRepoMutation((i: CreateInput<HostelBlock> & { id?: string }) => repo.upsertBlock(i), { invalidate: inv, success: 'Block saved' }),
    upsertRoom: useRepoMutation((i: CreateInput<HostelRoom> & { id?: string }) => repo.upsertRoom(i), { invalidate: inv, success: 'Room saved' }),
    inspectRoom: useRepoMutation(({ id, ok }: { id: string; ok: boolean }) => repo.inspectRoom(id, ok), { invalidate: inv, success: 'Inspection recorded' }),
    allot: useRepoMutation((i: { studentId: string; roomId: string; plan: HostelAllocation['plan'] }) => repo.allot(i), { invalidate: inv, success: (a) => (a.status === 'Active' ? 'Room allotted' : 'Added to waiting list') }),
    transfer: useRepoMutation(({ allocationId, roomId }: { allocationId: string; roomId: string }) => repo.transfer(allocationId, roomId), { invalidate: inv, success: 'Room transferred' }),
    vacate: useRepoMutation((id: string) => repo.vacate(id), { invalidate: inv, success: 'Room vacated' }),
    issuePass: useRepoMutation((i: Omit<CreateInput<HostelPass>, 'passNo' | 'status' | 'approvedBy'>) => repo.issuePass(i), { invalidate: inv, success: (p) => `Pass ${p.passNo} requested` }),
    decidePass: useRepoMutation(({ id, status }: { id: string; status: 'Approved' | 'Rejected' }) => repo.decidePass(id, status), { invalidate: inv, success: (p) => `Pass ${p.status.toLowerCase()}` }),
    markOut: useRepoMutation((id: string) => repo.markOut(id), { invalidate: inv, success: 'Marked out' }),
    markReturned: useRepoMutation((id: string) => repo.markReturned(id), { invalidate: inv, success: 'Marked returned' }),
    logVisitor: useRepoMutation((i: Omit<CreateInput<HostelVisitor>, 'outTime'>) => repo.logVisitor(i), { invalidate: inv, success: 'Visitor logged' }),
    visitorOut: useRepoMutation((id: string) => repo.visitorOut(id), { invalidate: inv, success: 'Visitor signed out' }),
    updateMenu: useRepoMutation(({ day, patch }: { day: number; patch: Partial<MessMenu> }) => repo.updateMenu(day, patch), { invalidate: inv, success: 'Menu updated' }),
    recordMessAttendance: useRepoMutation(({ date, meal, present }: { date: string; meal: MessAttendance['meal']; present: number }) => repo.recordMessAttendance(date, meal, present), { invalidate: inv, success: 'Meal attendance saved' }),
    upsertDiet: useRepoMutation((i: CreateInput<SpecialDiet> & { id?: string }) => repo.upsertDiet(i), { invalidate: inv, success: 'Diet saved' }),
    removeDiet: useRepoMutation((id: string) => repo.removeDiet(id), { invalidate: inv, success: 'Diet removed' }),
    payFee: useRepoMutation((id: string) => repo.payFee(id), { invalidate: inv, success: 'Hostel fee collected' }),
  };
}
