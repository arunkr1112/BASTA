import type { HostelAllocation, HostelBlock, HostelFeeLine, HostelPass, HostelRoom, HostelStats, HostelVisitor, MessAttendance, MessMenu, SpecialDiet } from '@/features/hostel/types';
import type { CreateInput } from '@/services/local/crud';

export interface HostelRepository {
  listBlocks(): Promise<HostelBlock[]>;
  upsertBlock(input: CreateInput<HostelBlock> & { id?: string }): Promise<HostelBlock>;
  listRooms(blockId?: string): Promise<HostelRoom[]>;
  upsertRoom(input: CreateInput<HostelRoom> & { id?: string }): Promise<HostelRoom>;
  inspectRoom(id: string, ok: boolean): Promise<HostelRoom>;

  listAllocations(filters?: { roomId?: string; blockId?: string; status?: HostelAllocation['status'] }): Promise<HostelAllocation[]>;
  allot(input: { studentId: string; roomId: string; plan: HostelAllocation['plan'] }): Promise<HostelAllocation>;
  transfer(allocationId: string, roomId: string): Promise<HostelAllocation>;
  vacate(allocationId: string): Promise<HostelAllocation>;

  listPasses(filters?: { studentId?: string; status?: HostelPass['status'] }): Promise<HostelPass[]>;
  issuePass(input: Omit<CreateInput<HostelPass>, 'passNo' | 'status' | 'approvedBy'>): Promise<HostelPass>;
  decidePass(id: string, status: 'Approved' | 'Rejected'): Promise<HostelPass>;
  markOut(id: string): Promise<HostelPass>;
  markReturned(id: string): Promise<HostelPass>;

  listVisitors(date?: string): Promise<HostelVisitor[]>;
  logVisitor(input: Omit<CreateInput<HostelVisitor>, 'outTime'>): Promise<HostelVisitor>;
  visitorOut(id: string): Promise<HostelVisitor>;

  menu(): Promise<MessMenu[]>;
  updateMenu(day: number, patch: Partial<MessMenu>): Promise<MessMenu[]>;
  messAttendance(date: string): Promise<MessAttendance[]>;
  recordMessAttendance(date: string, meal: MessAttendance['meal'], present: number): Promise<MessAttendance>;
  listDiets(): Promise<SpecialDiet[]>;
  upsertDiet(input: CreateInput<SpecialDiet> & { id?: string }): Promise<SpecialDiet>;
  removeDiet(id: string): Promise<void>;

  listFees(filters?: { studentId?: string; unpaidOnly?: boolean }): Promise<HostelFeeLine[]>;
  payFee(id: string): Promise<HostelFeeLine>;

  stats(): Promise<HostelStats>;
}
