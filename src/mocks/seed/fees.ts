import type { SchoolClass } from '@/features/academics/types';
import type {
  ConcessionType,
  Expense,
  FeeHead,
  FeeStructure,
  FeesState,
  LedgerEntry,
  Receipt,
  StudentConcession,
} from '@/features/fees/types';
import type { Student } from '@/features/students/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { addDays, createSeedRng, ts } from '@/mocks/seed/context';

// Ledger is seeded from July; earlier months are treated as archived to keep demo storage small.
const MONTHS = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];
const MONTH_LABEL: Record<string, string> = {
  '2026-04': 'Apr 2026', '2026-05': 'May 2026', '2026-06': 'Jun 2026', '2026-07': 'Jul 2026',
  '2026-08': 'Aug 2026', '2026-09': 'Sep 2026', '2026-10': 'Oct 2026', '2026-11': 'Nov 2026', '2026-12': 'Dec 2026',
};

export function seedFeeHeads(): FeeHead[] {
  return [
    { id: 'fh_tuition', name: 'Tuition fee', frequency: 'Monthly', taxable: false, refundable: false, order: 1, ...ts() },
    { id: 'fh_annual', name: 'Annual charges', frequency: 'Annual', taxable: false, refundable: false, order: 2, ...ts() },
    { id: 'fh_exam', name: 'Examination fee', frequency: 'Half-yearly', taxable: false, refundable: false, order: 3, ...ts() },
    { id: 'fh_activity', name: 'Activity fee', frequency: 'Quarterly', taxable: false, refundable: false, order: 4, ...ts() },
    { id: 'fh_admission', name: 'Admission fee', frequency: 'One-time', taxable: false, refundable: false, order: 5, ...ts() },
    { id: 'fh_transport', name: 'Transport fee', frequency: 'Monthly', taxable: false, refundable: true, order: 6, ...ts() },
  ];
}

export function seedFeeStructure(classes: SchoolClass[]): FeeStructure[] {
  const out: FeeStructure[] = [];
  let n = 1;
  for (const c of classes) {
    const tuition = c.order <= 3 ? 2200 : c.order <= 8 ? 2800 : c.order <= 11 ? 3400 : 4000;
    out.push(
      { id: `fs_${n++}`, classId: c.id, feeHeadId: 'fh_tuition', amount: tuition, dueDay: 10, ...ts() },
      { id: `fs_${n++}`, classId: c.id, feeHeadId: 'fh_annual', amount: 6000 + c.order * 200, dueDay: 15, ...ts() },
      { id: `fs_${n++}`, classId: c.id, feeHeadId: 'fh_exam', amount: c.order <= 3 ? 400 : 800, dueDay: 15, ...ts() },
      { id: `fs_${n++}`, classId: c.id, feeHeadId: 'fh_activity', amount: 900, dueDay: 15, ...ts() },
      { id: `fs_${n++}`, classId: c.id, feeHeadId: 'fh_admission', amount: 10000, dueDay: 15, ...ts() },
    );
  }
  return out;
}

export function seedConcessionTypes(): ConcessionType[] {
  return [
    { id: 'ct_rte', name: 'RTE', method: 'Percent', value: 100, appliesToHeadIds: ['fh_tuition', 'fh_annual', 'fh_exam', 'fh_activity'], approver: 'Principal', renewable: true, ...ts() },
    { id: 'ct_sibling', name: 'Sibling', method: 'Percent', value: 10, appliesToHeadIds: ['fh_tuition'], approver: 'Auto', renewable: false, ...ts() },
    { id: 'ct_staff', name: 'Staff ward', method: 'Percent', value: 50, appliesToHeadIds: ['fh_tuition'], approver: 'Principal', renewable: false, ...ts() },
    { id: 'ct_merit', name: 'Merit scholarship', method: 'Percent', value: 25, appliesToHeadIds: ['fh_tuition'], approver: 'Principal', renewable: true, ...ts() },
  ];
}

export function seedFees(classes: SchoolClass[], students: Student[], transportFee: Map<string, number>): FeesState {
  const rng = createSeedRng(41);
  const heads = seedFeeHeads();
  const structure = seedFeeStructure(classes);
  const concessionTypes = seedConcessionTypes();

  const studentConcessions: StudentConcession[] = [];
  const concessionOf = new Map<string, ConcessionType>();
  for (const s of students) {
    if (s.rteAdmission) {
      studentConcessions.push({ id: `sc_${studentConcessions.length + 1}`, studentId: s.id, concessionTypeId: 'ct_rte', status: 'Approved', approvedBy: 'Dr. Anita Sharma', ...ts() });
      concessionOf.set(s.id, concessionTypes[0]!);
    } else if (rng.chance(0.06)) {
      studentConcessions.push({ id: `sc_${studentConcessions.length + 1}`, studentId: s.id, concessionTypeId: 'ct_sibling', status: 'Approved', approvedBy: 'Auto', ...ts() });
      concessionOf.set(s.id, concessionTypes[1]!);
    } else if (rng.chance(0.02)) {
      studentConcessions.push({ id: `sc_${studentConcessions.length + 1}`, studentId: s.id, concessionTypeId: 'ct_staff', status: 'Approved', approvedBy: 'Dr. Anita Sharma', ...ts() });
      concessionOf.set(s.id, concessionTypes[2]!);
    }
  }
  // One pending concession request (feeds the Approvals inbox).
  const pendingStudent = students.find((s) => !concessionOf.has(s.id) && s.classId === 'cls_7');
  if (pendingStudent) {
    studentConcessions.push({ id: `sc_${studentConcessions.length + 1}`, studentId: pendingStudent.id, concessionTypeId: 'ct_merit', status: 'Pending', approvalId: 'apr_4', ...ts() });
  }

  const ledger: LedgerEntry[] = [];
  const receipts: Receipt[] = [];
  let ln = 1;
  let rn = 1;
  const structFor = (classId: string, headId: string) => structure.find((f) => f.classId === classId && f.feeHeadId === headId)?.amount ?? 0;

  // Payment behaviour profiles: prompt, usually-on-time, 30-day-late, 60-day-late, 90+ defaulter
  for (const s of students) {
    const profile = rng.next();
    const paidThroughIdx = profile < 0.62 ? 5 : profile < 0.8 ? 4 : profile < 0.9 ? 3 : profile < 0.96 ? 2 : 0;
    const conc = concessionOf.get(s.id);
    const concPct = (headId: string) => (conc && conc.appliesToHeadIds.includes(headId) ? conc.value : 0);
    const monthlyLines: { entryIds: string[]; month: string; total: number }[] = [];

    MONTHS.forEach((month, idx) => {
      const entriesThisMonth: LedgerEntry[] = [];
      const tuition = structFor(s.classId, 'fh_tuition');
      const push = (feeHeadId: string, period: string, label: string, amount: number, dueDate: string) => {
        if (amount <= 0) return;
        const concession = Math.round((amount * concPct(feeHeadId)) / 100);
        const net = amount - concession;
        const isPaid = idx <= paidThroughIdx || net === 0;
        const overdue = !isPaid && dueDate < DEMO_TODAY_ISO;
        const fine = overdue ? Math.min(500, Math.ceil((new Date(DEMO_TODAY_ISO).getTime() - new Date(dueDate).getTime()) / 86400000) * 5) : 0;
        const e: LedgerEntry = {
          id: `led_${ln++}`,
          studentId: s.id,
          feeHeadId,
          period,
          label,
          amount,
          concession,
          fine,
          paid: isPaid ? net : 0,
          dueDate,
          status: net === 0 ? 'Waived' : isPaid ? 'Paid' : 'Due',
          ...ts(),
        };
        ledger.push(e);
        if (isPaid && net > 0) entriesThisMonth.push(e);
      };
      push('fh_tuition', month, `Tuition fee · ${MONTH_LABEL[month]}`, tuition, `${month}-10`);
      const tf = transportFee.get(s.id);
      if (tf) push('fh_transport', month, `Transport fee · ${MONTH_LABEL[month]}`, tf, `${month}-10`);
      if (month === '2026-07') {
        push('fh_annual', '2026', 'Annual charges 2026-27', structFor(s.classId, 'fh_annual'), '2026-07-15');
        if (s.admissionDate >= '2026-03-01') push('fh_admission', '2026', 'Admission fee', structFor(s.classId, 'fh_admission'), '2026-07-15');
      }
      if (month === '2026-10') push('fh_exam', '2026-H2', 'Examination fee · Term 2', structFor(s.classId, 'fh_exam'), `${month}-15`);
      if (month === '2026-07' || month === '2026-10') push('fh_activity', `${month}-Q`, `Activity fee · ${month === '2026-07' ? 'Q2' : 'Q3'}`, 900, `${month}-15`);
      if (entriesThisMonth.length) {
        monthlyLines.push({ entryIds: entriesThisMonth.map((e) => e.id), month, total: entriesThisMonth.reduce((a, e) => a + e.amount - e.concession, 0) });
      }
    });

    for (const ml of monthlyLines) {
      const mode = rng.pick(['Cash', 'UPI', 'UPI', 'Card', 'Online', 'Cheque'] as const);
      const day = ml.month === '2026-12' ? rng.int(1, 4) : rng.int(1, 12);
      const date = `${ml.month}-${String(day).padStart(2, '0')}`;
      receipts.push({
        id: `rc_${rn}`,
        receiptNo: `RCT-${String(rn).padStart(5, '0')}`,
        studentId: s.id,
        date: date > DEMO_TODAY_ISO ? DEMO_TODAY_ISO : date,
        time: `${rng.int(9, 13)}:${String(rng.int(0, 59)).padStart(2, '0')}`,
        items: ml.entryIds.map((id) => {
          const e = ledger.find((x) => x.id === id)!;
          return { ledgerEntryId: id, label: e.label, amount: e.amount - e.concession };
        }),
        amount: ml.total,
        mode,
        reference: mode === 'UPI' ? `UPI${rng.int(100000000, 999999999)}` : mode === 'Cheque' ? `CHQ ${rng.int(100000, 999999)}` : undefined,
        collectedBy: mode === 'Online' ? 'Payment gateway' : 'Sanjay Kumar',
        status: 'Paid',
        ...ts(),
      });
      rn++;
    }
  }

  // A few of today's receipts for the day-end screen, plus one cancelled and one refund request.
  const todayStudents = rng.shuffle(students.filter((s) => ledger.some((l) => l.studentId === s.id && l.status === 'Due'))).slice(0, 6);
  for (const s of todayStudents) {
    const due = ledger.filter((l) => l.studentId === s.id && l.status === 'Due').sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 2);
    if (!due.length) continue;
    const amount = due.reduce((a, e) => a + e.amount - e.concession + e.fine, 0);
    for (const e of due) {
      e.paid = e.amount - e.concession;
      e.status = 'Paid';
    }
    const mode = rng.pick(['Cash', 'UPI', 'Card', 'Cash'] as const);
    receipts.push({
      id: `rc_${rn}`,
      receiptNo: `RCT-${String(rn).padStart(5, '0')}`,
      studentId: s.id,
      date: DEMO_TODAY_ISO,
      time: `${rng.int(8, 10)}:${String(rng.int(0, 59)).padStart(2, '0')}`,
      items: due.map((e) => ({ ledgerEntryId: e.id, label: e.label, amount: e.amount - e.concession + e.fine })),
      amount,
      mode,
      collectedBy: 'Sanjay Kumar',
      status: 'Paid',
      ...ts(),
    });
    rn++;
  }
  if (receipts.length > 10) {
    receipts[receipts.length - 1]!.status = 'Refund requested';
    receipts[receipts.length - 1]!.refundApprovalId = 'apr_6';
    receipts[receipts.length - 2]!.status = 'Cancelled';
    receipts[receipts.length - 2]!.cancelReason = 'Entered wrong fee head';
  }

  const expenses: Expense[] = [
    { id: 'exp_1', date: addDays(DEMO_TODAY_ISO, -4), vendor: 'Sharma Stationers', category: 'Stationery', description: 'A4 paper, markers, chalk', amount: 4200, mode: 'UPI', status: 'Paid', billNo: 'SS/1123', recordedBy: 'Sanjay Kumar', ...ts() },
    { id: 'exp_2', date: addDays(DEMO_TODAY_ISO, -7), vendor: 'City Uniforms', category: 'Uniform', description: 'Winter uniform stock', amount: 12000, mode: 'Bank transfer', status: 'Paid', billNo: 'CU/445', recordedBy: 'Sanjay Kumar', ...ts() },
    { id: 'exp_3', date: addDays(DEMO_TODAY_ISO, -10), vendor: 'UPPCL', category: 'Utility', description: 'November electricity bill', amount: 8500, mode: 'Online', status: 'Pending', recordedBy: 'Sanjay Kumar', ...ts() },
    { id: 'exp_4', date: addDays(DEMO_TODAY_ISO, -15), vendor: 'Gupta Plumbing', category: 'Maintenance', description: 'Washroom repair, block B', amount: 3500, mode: 'Cash', status: 'Paid', recordedBy: 'Sanjay Kumar', ...ts() },
    { id: 'exp_5', date: addDays(DEMO_TODAY_ISO, -20), vendor: 'Lab Supplies Co.', category: 'Lab', description: 'Chemistry reagents', amount: 6800, mode: 'Cheque', status: 'Paid', billNo: 'LS/209', recordedBy: 'Sanjay Kumar', ...ts() },
    { id: 'exp_6', date: addDays(DEMO_TODAY_ISO, -2), vendor: 'Indian Oil', category: 'Transport', description: 'Diesel for 3 buses', amount: 9400, mode: 'Card', status: 'Paid', recordedBy: 'Alok Pandey', ...ts() },
  ];

  return {
    heads,
    structure,
    lateFine: { graceDays: 5, type: 'Flat per day', value: 5, maxFine: 500 },
    concessionTypes,
    studentConcessions,
    ledger,
    receipts,
    expenses,
    dayCloses: [],
    receiptCounter: rn,
  };
}
