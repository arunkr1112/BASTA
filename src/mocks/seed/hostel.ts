import type { HostelAllocation, HostelBlock, HostelFeeLine, HostelPass, HostelRoom, HostelState, HostelVisitor, MessAttendance, SpecialDiet } from '@/features/hostel/types';
import { HOSTEL_PLANS } from '@/features/hostel/types';
import type { Student } from '@/features/students/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { addDays, createSeedRng, ts } from '@/mocks/seed/context';

export function seedHostel(students: Student[]): HostelState {
  const rng = createSeedRng(71);
  const blocks: HostelBlock[] = [
    { id: 'hb_a', name: 'Block A', type: 'Boys', wardenId: 'stf_002', wardenName: 'Mr. Rajesh Kumar', ...ts() },
    { id: 'hb_b', name: 'Block B', type: 'Boys', wardenId: 'stf_022', wardenName: 'Mr. Deepak Chauhan', ...ts() },
    { id: 'hb_c', name: 'Block C', type: 'Girls', wardenId: 'stf_017', wardenName: 'Mrs. Pooja Tiwari', ...ts() },
  ];
  const rooms: HostelRoom[] = [];
  for (const b of blocks) {
    for (let i = 1; i <= 12; i++) {
      rooms.push({ id: `hr_${b.id}_${i}`, blockId: b.id, number: `${b.name.slice(-1)}-${100 + i}`, floor: i <= 6 ? 1 : 2, beds: 2, lastInspectedOn: rng.chance(0.7) ? addDays(DEMO_TODAY_ISO, -rng.int(1, 20)) : undefined, inspectionOk: rng.chance(0.85), ...ts() });
    }
  }
  // Boarders: older students (Class 6+), ~26% of them.
  const eligible = students.filter((s) => ['cls_9', 'cls_10', 'cls_11', 'cls_12', 'cls_13'].includes(s.classId));
  const allocations: HostelAllocation[] = [];
  const occupancy = new Map<string, number>();
  for (const s of eligible) {
    if (!rng.chance(0.55)) continue;
    const pool = rooms.filter((r) => blocks.find((b) => b.id === r.blockId)!.type === (s.gender === 'Female' ? 'Girls' : 'Boys') && (occupancy.get(r.id) ?? 0) < r.beds);
    if (!pool.length) continue;
    const room = rng.pick(pool);
    occupancy.set(room.id, (occupancy.get(room.id) ?? 0) + 1);
    const plan = rng.chance(0.85) ? 'Full board' : 'Room only';
    allocations.push({ id: `ha_${allocations.length + 1}`, studentId: s.id, roomId: room.id, plan, monthlyFee: HOSTEL_PLANS[plan], deposit: 10000, depositPaid: rng.chance(0.92), since: '2026-04-01', status: 'Active', ...ts() });
  }
  const boarders = allocations.map((a) => a.studentId);
  const passes: HostelPass[] = [
    { id: 'hp_1', passNo: 'HP-001', studentId: boarders[0]!, type: 'Weekend leave', from: DEMO_TODAY_ISO, to: addDays(DEMO_TODAY_ISO, 2), reason: 'Family visit', parentApproved: true, status: 'Out', approvedBy: 'Mr. Rajesh Kumar', ...ts() },
    { id: 'hp_2', passNo: 'HP-002', studentId: boarders[3]!, type: 'Medical', from: addDays(DEMO_TODAY_ISO, -2), to: addDays(DEMO_TODAY_ISO, -1), reason: 'Dental appointment', parentApproved: true, status: 'Overdue', approvedBy: 'Mrs. Pooja Tiwari', ...ts() },
    { id: 'hp_3', passNo: 'HP-003', studentId: boarders[5]!, type: 'Outing', from: addDays(DEMO_TODAY_ISO, 1), to: addDays(DEMO_TODAY_ISO, 1), reason: 'Cousin\'s birthday', parentApproved: false, status: 'Pending', ...ts() },
    { id: 'hp_4', passNo: 'HP-004', studentId: boarders[8]!, type: 'Weekend leave', from: addDays(DEMO_TODAY_ISO, 6), to: addDays(DEMO_TODAY_ISO, 8), reason: 'Home visit', parentApproved: true, status: 'Pending', ...ts() },
    { id: 'hp_5', passNo: 'HP-005', studentId: boarders[2]!, type: 'Vacation', from: addDays(DEMO_TODAY_ISO, -30), to: addDays(DEMO_TODAY_ISO, -24), reason: 'Diwali', parentApproved: true, status: 'Returned', approvedBy: 'Mr. Rajesh Kumar', ...ts() },
  ];
  const visitors: HostelVisitor[] = [
    { id: 'hv_1', visitorName: 'Mrs. Sharma', relation: 'Mother', studentId: boarders[1]!, date: DEMO_TODAY_ISO, inTime: '10:00', outTime: '11:30', purpose: 'Parent visit', ...ts() },
    { id: 'hv_2', visitorName: 'Mr. Gupta', relation: 'Father', studentId: boarders[4]!, date: DEMO_TODAY_ISO, inTime: '14:00', outTime: '14:20', purpose: 'Dropped winter clothes', ...ts() },
    { id: 'hv_3', visitorName: 'Mrs. Singh', relation: 'Mother', studentId: boarders[6]!, date: DEMO_TODAY_ISO, inTime: '15:30', purpose: 'Parent visit', ...ts() },
    { id: 'hv_4', visitorName: 'Mr. Verma', relation: 'Uncle', studentId: boarders[7]!, date: addDays(DEMO_TODAY_ISO, -1), inTime: '16:00', outTime: '16:45', purpose: 'Visit', ...ts() },
  ];
  const menu = [
    ['Poha, boiled eggs, milk', 'Rice, dal, aloo gobi, salad, curd', 'Biscuits, tea', 'Roti, mixed veg, dal, rice, kheer'],
    ['Upma, banana, milk', 'Rajma chawal, salad, curd', 'Samosa, tea', 'Roti, paneer curry, dal, rice'],
    ['Paratha, curd, milk', 'Rice, sambar, cabbage poriyal, papad', 'Bread pakora, tea', 'Roti, egg curry / soya, dal, rice'],
    ['Idli, sambar, chutney', 'Chole bhature, salad', 'Fruit, tea', 'Khichdi, kadhi, papad, salad'],
    ['Cornflakes, boiled eggs, milk', 'Rice, dal tadka, bhindi, curd', 'Mathri, tea', 'Roti, chicken curry / paneer, rice'],
    ['Aloo paratha, pickle, milk', 'Veg pulao, raita, papad', 'Chowmein', 'Roti, dal makhani, jeera rice, gulab jamun'],
    ['Chole kulche, milk', 'Puri, chana, halwa', 'Pakora, tea', 'Roti, seasonal veg, dal, rice'],
  ].map(([breakfast, lunch, snacks, dinner], day) => ({ day: (day + 1) % 7, breakfast: breakfast!, lunch: lunch!, snacks: snacks!, dinner: dinner! }));
  const total = allocations.filter((a) => a.plan === 'Full board').length;
  const messAttendance: MessAttendance[] = [];
  for (let back = 7; back >= 0; back--) {
    const date = addDays(DEMO_TODAY_ISO, -back);
    for (const meal of ['Breakfast', 'Lunch', 'Snacks', 'Dinner'] as const) {
      if (back === 0 && (meal === 'Snacks' || meal === 'Dinner')) continue;
      messAttendance.push({ id: `ma_${date}_${meal}`, date, meal, present: Math.max(0, total - rng.int(0, 8)), total, ...ts() });
    }
  }
  const diets: SpecialDiet[] = [
    { id: 'sd_1', studentId: boarders[9]!, diet: 'Jain vegetarian', notes: 'No onion, no garlic', ...ts() },
    { id: 'sd_2', studentId: boarders[10]!, diet: 'Gluten-free', notes: 'Celiac disease', ...ts() },
    { id: 'sd_3', studentId: boarders[11]!, diet: 'Lactose-free', notes: 'Lactose intolerant', ...ts() },
    { id: 'sd_4', studentId: boarders[12]!, diet: 'Egg allergy', notes: 'Carries EpiPen', ...ts() },
  ];
  const fees: HostelFeeLine[] = [];
  for (const a of allocations) {
    for (const month of ['2026-10', '2026-11', '2026-12']) {
      const paid = month === '2026-12' ? rng.chance(0.3) : month === '2026-11' ? rng.chance(0.85) : true;
      fees.push({ id: `hf_${fees.length + 1}`, studentId: a.studentId, month, amount: a.monthlyFee, paid, paidOn: paid ? `${month}-${String(rng.int(1, 9)).padStart(2, '0')}` : undefined, ...ts() });
    }
  }
  return { blocks, rooms, allocations, passes, visitors, menu, messAttendance, diets, fees, passCounter: passes.length + 1 };
}
