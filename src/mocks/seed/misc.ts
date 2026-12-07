import type { Approval, ApprovalComment } from '@/features/approvals/types';
import type { AuditEvent } from '@/features/audit/types';
import type { PayrollRun, Staff } from '@/features/staff/types';
import type { DisciplineRecord, EarlyPass, Student, StudentDocument, StudentLeave } from '@/features/students/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { addDays, createSeedRng, ts } from '@/mocks/seed/context';

export function seedApprovals(students: Student[]): Approval[] {
  const s = (i: number) => students[i]!;
  const d = (back: number) => addDays(DEMO_TODAY_ISO, -back);
  const at = (back: number, time: string) => `${d(back)}T${time}:00.000Z`;

  // Seeded discussion on a couple of tickets, so the thread/notifications UI has
  // something to show on first load.
  const leaveThread: ApprovalComment[] = [
    {
      id: 'cmt_1',
      at: at(1, '09:40'),
      author: 'Dr. Anita Sharma',
      role: 'principal',
      body: 'Who will cover your classes while you are away? Please share the arrangement.',
      kind: 'info-request',
    },
  ];
  const purchaseThread: ApprovalComment[] = [
    {
      id: 'cmt_2',
      at: at(3, '14:15'),
      author: 'Sanjay Kumar',
      role: 'accountant',
      body: 'Please attach the vendor quotation before this is forwarded for approval.',
      kind: 'comment',
    },
  ];

  return [
    { id: 'apr_1', requestId: 1001, type: 'Leave', title: 'Sick leave — ' + s(5).name, detail: '1 day, medical note attached', requestedBy: 'Parent of ' + s(5).name, requestedOn: d(1), ref: { module: 'students.leave', id: 'stl_1' }, status: 'Pending', priority: 'Normal', thread: [], ...ts() },
    { id: 'apr_2', requestId: 1002, type: 'Leave', title: 'Casual leave — Priya Singh (Teacher)', detail: '2 days from ' + addDays(DEMO_TODAY_ISO, 4), requestedBy: 'Priya Singh', requestedOn: d(1), ref: { module: 'staff.leave', id: 'slv_3' }, status: 'Pending', priority: 'Normal', thread: leaveThread, infoRequested: true, ...ts() },
    { id: 'apr_3', requestId: 1003, type: 'Leave', title: 'Sick leave — ' + s(20).name, detail: '3 days, medical note attached', requestedBy: 'Parent of ' + s(20).name, requestedOn: d(2), ref: { module: 'students.leave', id: 'stl_2' }, status: 'Pending', priority: 'Normal', thread: [], ...ts() },
    { id: 'apr_4', requestId: 1004, type: 'Concession', title: 'Merit scholarship — Class 7 student', detail: '25% on tuition fee for 2026-27', requestedBy: 'Sanjay Kumar', requestedOn: d(3), ref: { module: 'fees.concession', id: 'sc_pending' }, status: 'Pending', priority: 'Normal', thread: [], ...ts() },
    { id: 'apr_5', requestId: 1005, type: 'Certificate', title: 'Transfer certificate — ' + s(100).name, detail: 'Family relocating to Bengaluru', requestedBy: 'Kavita Joshi', requestedOn: d(2), ref: { module: 'students.document', id: 'doc_2' }, status: 'Pending', priority: 'High', thread: [], ...ts() },
    { id: 'apr_6', requestId: 1006, type: 'Refund', title: 'Refund request — duplicate receipt', detail: 'Parent paid twice via UPI', requestedBy: 'Sanjay Kumar', requestedOn: d(0), ref: { module: 'fees.receipt', id: 'rc_last' }, status: 'Pending', priority: 'High', thread: [], ...ts() },
    { id: 'apr_7', requestId: 1007, type: 'Admission', title: 'Admission approval — new enquiry', detail: 'Documents complete, seat available', requestedBy: 'Kavita Joshi', requestedOn: d(1), ref: { module: 'admissions.enquiry', id: 'enq_offer' }, status: 'Pending', priority: 'Normal', thread: [], ...ts() },
    { id: 'apr_8', requestId: 1008, type: 'Leave', title: 'Earned leave — Pooja Tiwari (Teacher)', detail: '5 days from ' + addDays(DEMO_TODAY_ISO, 10), requestedBy: 'Pooja Tiwari', requestedOn: d(0), ref: { module: 'staff.leave', id: 'slv_4' }, status: 'Pending', priority: 'Normal', thread: [], ...ts() },
    { id: 'apr_9', requestId: 1009, type: 'Purchase', title: 'Purchase order — Chemistry lab kit', detail: 'PO-003 to Lab Supplies Co., ₹12,000', requestedBy: 'Manoj Lal', requestedOn: d(4), ref: { module: 'inventory.po', id: 'po_3' }, status: 'Pending', priority: 'Normal', thread: purchaseThread, ...ts() },
    { id: 'apr_10', requestId: 1010, type: 'Leave', title: 'Sick leave — Rahul Verma (Teacher)', detail: '2 days', requestedBy: 'Rahul Verma', requestedOn: d(13), ref: { module: 'staff.leave', id: 'slv_5' }, status: 'Approved', decidedBy: 'Dr. Anita Sharma', decidedOn: d(12), priority: 'Normal', thread: [{ id: 'cmt_3', at: at(12, '11:00'), author: 'Dr. Anita Sharma', role: 'principal', body: 'Approved', kind: 'decision' }], ...ts() },
    { id: 'apr_11', requestId: 1011, type: 'Concession', title: 'RTE concession — ' + s(31).name, detail: 'Documents verified', requestedBy: 'Kavita Joshi', requestedOn: d(30), status: 'Approved', decidedBy: 'Dr. Anita Sharma', decidedOn: d(29), priority: 'Normal', thread: [], ...ts() },
    { id: 'apr_12', requestId: 1012, type: 'Fine waiver', title: 'Library fine waiver — ' + s(60).name, detail: '₹50, book returned during illness', requestedBy: 'Meera Nair', requestedOn: d(9), status: 'Rejected', decidedBy: 'Dr. Anita Sharma', decidedOn: d(8), note: 'Policy allows waiver only with medical certificate', priority: 'Normal', thread: [], ...ts() },
  ];
}

export function seedStudentExtras(students: Student[]) {
  const rng = createSeedRng(53);
  const d = (back: number) => addDays(DEMO_TODAY_ISO, -back);
  const s = (i: number) => students[i]!;
  const documents: StudentDocument[] = [
    { id: 'doc_1', studentId: s(0).id, type: 'Bonafide certificate', status: 'Ready', requestedOn: d(6), requestedBy: 'Parent', serialNo: 'BON/2026/041', ...ts() },
    { id: 'doc_2', studentId: s(100).id, type: 'Transfer certificate', status: 'Pending approval', requestedOn: d(2), requestedBy: 'Kavita Joshi', approvalId: 'apr_5', ...ts() },
    { id: 'doc_3', studentId: s(40).id, type: 'Character certificate', status: 'Processing', requestedOn: d(3), requestedBy: 'Parent', ...ts() },
    { id: 'doc_4', studentId: s(12).id, type: 'ID card', status: 'Issued', requestedOn: d(12), issuedOn: d(9), requestedBy: 'Class teacher', serialNo: 'ID/2026/1187', ...ts() },
    { id: 'doc_5', studentId: s(77).id, type: 'Bonafide certificate', status: 'Issued', requestedOn: d(20), issuedOn: d(18), requestedBy: 'Parent', serialNo: 'BON/2026/038', ...ts() },
    { id: 'doc_6', studentId: s(88).id, type: 'Fee certificate', status: 'Requested', requestedOn: d(0), requestedBy: 'Parent', ...ts() },
  ];
  const discipline: DisciplineRecord[] = [
    { id: 'dis_1', studentId: s(66).id, date: d(3), type: 'Warning', description: 'Disruptive during Mathematics period', action: 'Verbal warning, parent informed', recordedBy: 'Rahul Verma', status: 'Open', followUpOn: addDays(DEMO_TODAY_ISO, 7), ...ts() },
    { id: 'dis_2', studentId: s(110).id, date: d(7), type: 'Counselling', description: 'Late to school 5 times this month', action: 'Counselling session scheduled', recordedBy: 'Anjali Nair', status: 'In progress', followUpOn: addDays(DEMO_TODAY_ISO, 5), ...ts() },
    { id: 'dis_3', studentId: s(95).id, date: d(10), type: 'Warning', description: 'Not in uniform', action: 'Verbal warning', recordedBy: 'Priya Singh', status: 'Resolved', ...ts() },
    { id: 'dis_4', studentId: s(130).id, date: d(4), type: 'Award', description: 'First place in inter-school athletics', action: 'Certificate of excellence', recordedBy: 'Deepak Chauhan', status: 'Noted', ...ts() },
    { id: 'dis_5', studentId: s(23).id, date: d(15), type: 'Parent meeting', description: 'Declining marks in two subjects', action: 'Remedial classes agreed', recordedBy: 'Anjali Nair', status: 'Resolved', ...ts() },
  ];
  const leaves: StudentLeave[] = [
    { id: 'stl_1', studentId: s(5).id, type: 'Sick', from: d(0), to: d(0), reason: 'Fever, doctor advised rest', status: 'Pending', requestedBy: 'Parent', approvalId: 'apr_1', ...ts() },
    { id: 'stl_2', studentId: s(20).id, type: 'Medical', from: addDays(DEMO_TODAY_ISO, 1), to: addDays(DEMO_TODAY_ISO, 3), reason: 'Minor surgery', status: 'Pending', requestedBy: 'Parent', approvalId: 'apr_3', ...ts() },
    { id: 'stl_3', studentId: s(50).id, type: 'Family function', from: addDays(DEMO_TODAY_ISO, 5), to: addDays(DEMO_TODAY_ISO, 6), reason: 'Cousin\'s wedding', status: 'Approved', requestedBy: 'Parent', ...ts() },
    { id: 'stl_4', studentId: s(72).id, type: 'Travel', from: d(10), to: d(8), reason: 'Out of station', status: 'Approved', requestedBy: 'Parent', ...ts() },
  ];
  const earlyPasses: EarlyPass[] = [
    { id: 'ep_1', passNo: 'GP-001', studentId: s(9).id, date: DEMO_TODAY_ISO, time: '11:30', pickedBy: 'Mother', relation: 'Mother', reason: 'Doctor appointment', issuedBy: 'Kavita Joshi', verifiedAtGate: true, ...ts() },
    { id: 'ep_2', passNo: 'GP-002', studentId: s(33).id, date: DEMO_TODAY_ISO, time: '12:45', pickedBy: 'Father', relation: 'Father', reason: 'Family emergency', issuedBy: 'Kavita Joshi', verifiedAtGate: false, ...ts() },
    { id: 'ep_3', passNo: 'GP-003', studentId: s(58).id, date: d(1), time: '10:15', pickedBy: 'Grandfather', relation: 'Guardian', reason: 'Unwell', issuedBy: 'Kavita Joshi', verifiedAtGate: true, ...ts() },
  ];
  void rng;
  return { documents, discipline, leaves, earlyPasses };
}

export function seedPayroll(staff: Staff[]): PayrollRun[] {
  const run = (month: string, status: PayrollRun['status'], lopFor: string[] = []): PayrollRun => ({
    id: `pay_${month}`,
    month,
    status,
    lines: staff.map((s) => {
      const gross = s.salary.basic + s.salary.hra + s.salary.da + s.salary.allowances;
      const pf = Math.round(Math.min(s.salary.basic, 15000) * 0.12);
      const esi = gross <= 21000 ? Math.round(gross * 0.0075) : 0;
      const tds = gross > 60000 ? Math.round(gross * 0.1) : gross > 45000 ? Math.round(gross * 0.05) : 0;
      const lopDays = lopFor.includes(s.id) ? 1 : 0;
      const lopAmount = Math.round((gross / 26) * lopDays);
      return { staffId: s.id, gross, pf, esi, tds, lopDays, lopAmount, net: gross - pf - esi - tds - lopAmount };
    }),
    processedBy: status === 'Draft' ? undefined : 'Sanjay Kumar',
    processedOn: status === 'Draft' ? undefined : `${month}-28`,
    ...ts(),
  });
  return [run('2026-10', 'Paid'), run('2026-11', 'Paid', ['stf_016']), run('2026-12', 'Draft', ['stf_006'])];
}

export function seedAudit(): AuditEvent[] {
  const rows: [number, string, string, string, string, string, boolean][] = [
    [0, 'Sanjay Kumar', 'accountant', 'Fees', 'Receipt issued', 'RCT-01342 · ₹3,700 · UPI', false],
    [0, 'Priya Singh', 'teacher', 'Attendance', 'Attendance marked', 'Class 1-A · 7 present, 1 absent', false],
    [0, 'Kavita Joshi', 'frontoffice', 'Front Office', 'Gate pass issued', 'GP-002 · family emergency', false],
    [1, 'Admin', 'admin', 'Roles', 'Permission changed', 'Teacher: exams:enter_marks enabled', true],
    [1, 'Dr. Anita Sharma', 'principal', 'Approvals', 'Approved', 'Sick leave — Rahul Verma', false],
    [1, 'Alok Pandey', 'transport', 'Transport', 'Student allocated', 'Route 2 · Vibhuti Khand', false],
    [2, 'Meera Nair', 'librarian', 'Library', 'Book issued', 'Wings of Fire → Class 3 student', false],
    [2, 'Admin', 'admin', 'Students', 'Student record edited', 'Address updated for SPS-2026-0045', true],
    [3, 'Sanjay Kumar', 'accountant', 'Fees', 'Receipt cancelled', 'RCT-01339 · wrong fee head', true],
    [3, 'Admin', 'admin', 'Settings', 'Backup completed', 'Manual backup · 186 MB', false],
    [4, 'Admin', 'admin', 'Users', 'Login', 'Admin signed in from Chrome on macOS', false],
    [5, 'Amit Mishra', 'teacher', 'Exams', 'Marks entered', 'Unit Test 2 · Class 8-A · Science', false],
    [6, 'Kavita Joshi', 'frontoffice', 'Admissions', 'Enquiry created', 'ENQ-0031 · Class 1', false],
    [7, 'Admin', 'admin', 'Communication', 'Notice published', 'Winter uniform from 15 Dec', false],
    [8, 'Dr. Anita Sharma', 'principal', 'Approvals', 'Rejected', 'Library fine waiver', false],
    [9, 'Admin', 'admin', 'Privacy', 'Data export', 'Student list exported (CSV)', true],
    [10, 'Sanjay Kumar', 'accountant', 'Fees', 'Day-end closed', 'Cash ₹18,400 matched', false],
    [12, 'Admin', 'admin', 'Users', 'Role assigned', 'Priya Singh + Librarian', true],
    [14, 'Alok Pandey', 'transport', 'Transport', 'Incident reported', 'Route 3 · delay 20 min', false],
    [16, 'Admin', 'admin', 'Settings', 'Integration updated', 'SMS provider DLT approved', false],
  ];
  return rows.map(([back, actor, role, module, action, detail, sensitive], i) => ({
    id: `aud_${i + 1}`,
    at: `${addDays(DEMO_TODAY_ISO, -back)}T${String(9 + (i % 6)).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}:00.000Z`,
    actor,
    role,
    module,
    action,
    detail,
    sensitive,
    ...ts(),
  }));
}
