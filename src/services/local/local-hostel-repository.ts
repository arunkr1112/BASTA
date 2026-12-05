import type { HostelRepository } from '@/features/hostel/repository';
import { HOSTEL_PLANS, hostelStateSchema, type HostelAllocation, type HostelBlock, type HostelFeeLine, type HostelPass, type HostelRoom, type HostelState, type HostelStats, type HostelVisitor, type MessAttendance, type MessMenu, type SpecialDiet } from '@/features/hostel/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { getSeed } from '@/mocks/seed';
import { currentActor } from '@/services/actor';
import { ConflictError, NotFoundError } from '@/services/errors';
import { addToCollection, patchInCollection, removeFromCollection, type CreateInput } from '@/services/local/crud';
import { logAudit } from '@/services/local/local-audit-repository';
import { newId } from '@/lib/id';
import { nowISO, stamp, type BaseEntity } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const hostelStore = createLocalStore<HostelState>({
  name: 'hostel',
  version: 1,
  schema: hostelStateSchema,
  seed: () => getSeed().hostel,
});

type Key = 'blocks' | 'rooms' | 'allocations' | 'passes' | 'visitors' | 'messAttendance' | 'diets' | 'fees';
const add = <T extends BaseEntity>(key: Key, input: CreateInput<T>, prefix: string) => addToCollection<HostelState, T>(hostelStore, key, input, prefix);
const patch = <T extends BaseEntity>(key: Key, id: string, p: Partial<CreateInput<T>>, name: string) => patchInCollection<HostelState, T>(hostelStore, key, id, p, name);
const today = () => (import.meta.env.MODE === 'test' ? DEMO_TODAY_ISO : nowISO().slice(0, 10));

export class LocalHostelRepository implements HostelRepository {
  listBlocks = async () => hostelStore.read().blocks;
  async upsertBlock(input: CreateInput<HostelBlock> & { id?: string }) {
    const { id, ...rest } = input;
    return id ? patch<HostelBlock>('blocks', id, rest, 'Block') : add<HostelBlock>('blocks', rest, 'hb');
  }
  listRooms = async (blockId?: string) => hostelStore.read().rooms.filter((r) => !blockId || r.blockId === blockId).sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
  async upsertRoom(input: CreateInput<HostelRoom> & { id?: string }) {
    const { id, ...rest } = input;
    return id ? patch<HostelRoom>('rooms', id, rest, 'Room') : add<HostelRoom>('rooms', rest, 'hr');
  }
  inspectRoom = async (id: string, ok: boolean) => patch<HostelRoom>('rooms', id, { lastInspectedOn: today(), inspectionOk: ok }, 'Room');

  listAllocations = async (filters: { roomId?: string; blockId?: string; status?: HostelAllocation['status'] } = {}) => {
    const s = hostelStore.read();
    return s.allocations
      .filter((a) => !filters.roomId || a.roomId === filters.roomId)
      .filter((a) => !filters.blockId || s.rooms.find((r) => r.id === a.roomId)?.blockId === filters.blockId)
      .filter((a) => (filters.status ? a.status === filters.status : a.status !== 'Vacated'));
  };
  async allot(input: { studentId: string; roomId: string; plan: HostelAllocation['plan'] }) {
    const s = hostelStore.read();
    const room = s.rooms.find((r) => r.id === input.roomId);
    if (!room) throw new NotFoundError('Room', input.roomId);
    if (s.allocations.some((a) => a.studentId === input.studentId && a.status === 'Active')) throw new ConflictError('Student already has a room');
    const occupied = s.allocations.filter((a) => a.roomId === room.id && a.status === 'Active').length;
    const status: HostelAllocation['status'] = occupied >= room.beds ? 'Waiting' : 'Active';
    const a = add<HostelAllocation>('allocations', { ...input, monthlyFee: HOSTEL_PLANS[input.plan], deposit: 10000, depositPaid: false, since: today(), status }, 'ha');
    logAudit('Hostel', status === 'Active' ? 'Room allotted' : 'Added to waiting list', `${input.studentId} → ${room.number}`);
    return a;
  }
  async transfer(allocationId: string, roomId: string) {
    const s = hostelStore.read();
    const room = s.rooms.find((r) => r.id === roomId);
    if (!room) throw new NotFoundError('Room', roomId);
    if (s.allocations.filter((a) => a.roomId === roomId && a.status === 'Active').length >= room.beds) throw new ConflictError('That room is full');
    return patch<HostelAllocation>('allocations', allocationId, { roomId, status: 'Active' }, 'Allocation');
  }
  vacate = async (allocationId: string) => {
    const u = patch<HostelAllocation>('allocations', allocationId, { status: 'Vacated' }, 'Allocation');
    logAudit('Hostel', 'Room vacated', u.studentId);
    return u;
  };

  listPasses = async (filters: { studentId?: string; status?: HostelPass['status'] } = {}) =>
    hostelStore.read().passes.filter((p) => !filters.studentId || p.studentId === filters.studentId).filter((p) => !filters.status || p.status === filters.status).sort((a, b) => b.from.localeCompare(a.from));
  async issuePass(input: Omit<CreateInput<HostelPass>, 'passNo' | 'status' | 'approvedBy'>) {
    const s = hostelStore.read();
    const n = s.passCounter;
    hostelStore.write({ ...s, passCounter: n + 1 });
    return add<HostelPass>('passes', { ...input, passNo: `HP-${String(n).padStart(3, '0')}`, status: 'Pending' }, 'hp');
  }
  decidePass = async (id: string, status: 'Approved' | 'Rejected') => patch<HostelPass>('passes', id, { status, approvedBy: currentActor().name }, 'Pass');
  markOut = async (id: string) => patch<HostelPass>('passes', id, { status: 'Out' }, 'Pass');
  markReturned = async (id: string) => patch<HostelPass>('passes', id, { status: 'Returned' }, 'Pass');

  listVisitors = async (date?: string) => hostelStore.read().visitors.filter((v) => !date || v.date === date).sort((a, b) => (b.date + b.inTime).localeCompare(a.date + a.inTime));
  logVisitor = async (input: Omit<CreateInput<HostelVisitor>, 'outTime'>) => add<HostelVisitor>('visitors', input, 'hv');
  visitorOut = async (id: string) => {
    const d = new Date();
    return patch<HostelVisitor>('visitors', id, { outTime: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }, 'Visitor');
  };

  menu = async () => hostelStore.read().menu.sort((a, b) => a.day - b.day);
  async updateMenu(day: number, p: Partial<MessMenu>) {
    return hostelStore.update((s) => ({ ...s, menu: s.menu.map((m) => (m.day === day ? { ...m, ...p } : m)) })).menu;
  }
  messAttendance = async (date: string) => hostelStore.read().messAttendance.filter((m) => m.date === date);
  async recordMessAttendance(date: string, meal: MessAttendance['meal'], present: number) {
    const s = hostelStore.read();
    const total = s.allocations.filter((a) => a.status === 'Active' && a.plan === 'Full board').length;
    const existing = s.messAttendance.find((m) => m.date === date && m.meal === meal);
    if (existing) return patch<MessAttendance>('messAttendance', existing.id, { present, total }, 'Mess attendance');
    const rec = stamp({ date, meal, present, total }, newId('ma')) as MessAttendance;
    hostelStore.update((st) => ({ ...st, messAttendance: [...st.messAttendance, rec] }));
    return rec;
  }
  listDiets = async () => hostelStore.read().diets;
  async upsertDiet(input: CreateInput<SpecialDiet> & { id?: string }) {
    const { id, ...rest } = input;
    return id ? patch<SpecialDiet>('diets', id, rest, 'Diet') : add<SpecialDiet>('diets', rest, 'sd');
  }
  removeDiet = async (id: string) => removeFromCollection(hostelStore, 'diets', id);

  listFees = async (filters: { studentId?: string; unpaidOnly?: boolean } = {}) =>
    hostelStore.read().fees.filter((f) => !filters.studentId || f.studentId === filters.studentId).filter((f) => !filters.unpaidOnly || !f.paid).sort((a, b) => b.month.localeCompare(a.month));
  payFee = async (id: string) => {
    const u = patch<HostelFeeLine>('fees', id, { paid: true, paidOn: today() }, 'Hostel fee');
    logAudit('Hostel', 'Hostel fee collected', `${u.studentId} · ${u.month} · ₹${u.amount}`);
    return u;
  };

  async stats(): Promise<HostelStats> {
    const s = hostelStore.read();
    const t = today();
    const active = s.allocations.filter((a) => a.status === 'Active');
    const byBlock = s.blocks.map((b) => {
      const rooms = s.rooms.filter((r) => r.blockId === b.id);
      const capacity = rooms.reduce((a, r) => a + r.beds, 0);
      const occupied = active.filter((a) => rooms.some((r) => r.id === a.roomId)).length;
      return { blockId: b.id, name: b.name, capacity, occupied };
    });
    const capacity = byBlock.reduce((a, b) => a + b.capacity, 0);
    const unpaid = s.fees.filter((f) => !f.paid);
    return {
      capacity,
      occupied: active.length,
      occupancyPercent: capacity ? Math.round((active.length / capacity) * 100) : 0,
      byBlock,
      onLeaveNow: s.passes.filter((p) => p.status === 'Out' || p.status === 'Overdue').length,
      passesPending: s.passes.filter((p) => p.status === 'Pending').length,
      visitorsToday: s.visitors.filter((v) => v.date === t).length,
      duesTotal: unpaid.reduce((a, f) => a + f.amount, 0),
      duesStudents: new Set(unpaid.map((f) => f.studentId)).size,
      messToday: s.messAttendance.filter((m) => m.date === t).map((m) => ({ meal: m.meal, present: m.present, total: m.total })),
      specialDiets: s.diets.length,
      roomsToInspect: s.rooms.filter((r) => !r.lastInspectedOn || r.lastInspectedOn < t.slice(0, 8) + '01' || !r.inspectionOk).length,
    };
  }
}
