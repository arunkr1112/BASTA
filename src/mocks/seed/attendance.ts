import type { AttendanceCancellation, AttendanceRecord, AttendanceState } from '@/features/attendance/types';
import type { Staff, StaffAttendance, StaffLeave } from '@/features/staff/types';
import type { Student } from '@/features/students/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { addDays, createSeedRng, dayOfWeek, ts } from '@/mocks/seed/context';
import { CLASS_TEACHERS } from '@/mocks/seed/staff';

/** Working days: last `count` dates before (and excluding) today that are not Sunday or closed. */
export function recentWorkingDays(count: number, closed: Set<string>, includeToday = false): string[] {
  const days: string[] = [];
  let back = includeToday ? 0 : 1;
  while (days.length < count) {
    const d = addDays(DEMO_TODAY_ISO, -back);
    if (dayOfWeek(d) !== 0 && !closed.has(d)) days.push(d);
    back++;
    if (back > 120) break;
  }
  return days.reverse();
}

export function seedAttendance(students: Student[], closed: Set<string>): AttendanceState {
  const rng = createSeedRng(31);
  const days = recentWorkingDays(15, closed);
  // A few chronic absentees and a few habitually late students.
  const chronic = new Set(rng.shuffle(students.map((s) => s.id)).slice(0, 7));
  const lateOnes = new Set(rng.shuffle(students.map((s) => s.id)).slice(0, 6));
  const records: AttendanceRecord[] = [];
  let n = 1;
  for (const date of days) {
    for (const s of students) {
      const r = rng.next();
      let status: AttendanceRecord['status'] = 'Present';
      if (chronic.has(s.id)) status = r < 0.35 ? 'Absent' : r < 0.4 ? 'Leave' : 'Present';
      else if (lateOnes.has(s.id)) status = r < 0.3 ? 'Late' : r < 0.34 ? 'Absent' : 'Present';
      else status = r < 0.04 ? 'Absent' : r < 0.055 ? 'Leave' : r < 0.07 ? 'Late' : 'Present';
      records.push({
        id: `att_${n++}`,
        studentId: s.id,
        sectionId: s.sectionId,
        date,
        status,
        markedBy: CLASS_TEACHERS[s.sectionId] ?? 'stf_003',
        parentNotified: status === 'Absent',
        ...ts(),
      });
    }
  }
  // Today: only some sections have marked attendance so far (realistic mid-morning state).
  const today = DEMO_TODAY_ISO;
  if (dayOfWeek(today) !== 0 && !closed.has(today)) {
    const markedSections = new Set(
      [...new Set(students.map((s) => s.sectionId))].filter((_, i) => i % 7 !== 3),
    );
    for (const s of students) {
      if (!markedSections.has(s.sectionId)) continue;
      const r = rng.next();
      const status: AttendanceRecord['status'] = chronic.has(s.id) && r < 0.4 ? 'Absent' : r < 0.05 ? 'Absent' : r < 0.07 ? 'Late' : 'Present';
      records.push({
        id: `att_${n++}`,
        studentId: s.id,
        sectionId: s.sectionId,
        date: today,
        status,
        markedBy: CLASS_TEACHERS[s.sectionId] ?? 'stf_003',
        parentNotified: status === 'Absent',
        ...ts(),
      });
    }
  }
  // A couple of whole sessions cancelled instead of marked, so the mark-attendance
  // page and the calendar's "Cancelled" blocker have something to show.
  const sectionIds = [...new Set(students.map((s) => s.sectionId))];
  const cancellations: AttendanceCancellation[] = [];
  if (sectionIds[0]) {
    cancellations.push({
      id: 'attcxl_1',
      sectionId: sectionIds[0],
      date: addDays(DEMO_TODAY_ISO, -3),
      reason: 'Republic Day rehearsal in the main hall',
      markedBy: CLASS_TEACHERS[sectionIds[0]] ?? 'stf_003',
      ...ts(),
    });
  }
  if (sectionIds[1]) {
    cancellations.push({
      id: 'attcxl_2',
      sectionId: sectionIds[1],
      date: addDays(DEMO_TODAY_ISO, 2),
      reason: 'Annual sports day — no regular classes',
      markedBy: CLASS_TEACHERS[sectionIds[1]] ?? 'stf_003',
      ...ts(),
    });
  }

  return {
    records,
    rules: {
      mode: 'Daily',
      lateAfter: '08:15',
      halfDayAfter: '11:00',
      minimumPercent: 75,
      notifyParentsOnAbsence: true,
      lockAfterDays: 3,
    },
    cancellations,
  };
}

export function seedStaffAttendance(staff: Staff[], closed: Set<string>) {
  const rng = createSeedRng(37);
  const days = recentWorkingDays(15, closed, true);
  const attendance: StaffAttendance[] = [];
  let n = 1;
  // Two teachers are absent today (drives the substitutions screen).
  const absentToday = new Set(['stf_006', 'stf_008']);
  for (const date of days) {
    for (const s of staff) {
      const isToday = date === DEMO_TODAY_ISO;
      const r = rng.next();
      let status: StaffAttendance['status'] = 'Present';
      if (isToday && absentToday.has(s.id)) status = 'Leave';
      else if (r < 0.03) status = 'Absent';
      else if (r < 0.05) status = 'Leave';
      else if (r < 0.12) status = 'Late';
      const inMin = status === 'Late' ? rng.int(16, 45) : rng.int(-25, 12);
      const h = 8 + Math.floor((inMin + 60) / 60) - 1;
      const m = ((inMin + 60) % 60).toString().padStart(2, '0');
      attendance.push({
        id: `satt_${n++}`,
        staffId: s.id,
        date,
        status,
        inTime: status === 'Absent' || status === 'Leave' ? undefined : `${String(h).padStart(2, '0')}:${m}`,
        outTime: status === 'Absent' || status === 'Leave' || isToday ? undefined : '14:10',
        source: rng.chance(0.8) ? 'Biometric' : 'Manual',
        ...ts(),
      });
    }
  }
  const leaves: StaffLeave[] = [
    { id: 'slv_1', staffId: 'stf_006', type: 'Casual', from: DEMO_TODAY_ISO, to: addDays(DEMO_TODAY_ISO, 1), days: 2, reason: 'Family function', status: 'Approved', ...ts() },
    { id: 'slv_2', staffId: 'stf_008', type: 'Sick', from: DEMO_TODAY_ISO, to: DEMO_TODAY_ISO, days: 1, reason: 'Fever', status: 'Approved', ...ts() },
    { id: 'slv_3', staffId: 'stf_003', type: 'Casual', from: addDays(DEMO_TODAY_ISO, 4), to: addDays(DEMO_TODAY_ISO, 5), days: 2, reason: 'Personal work', status: 'Pending', approvalId: 'apr_2', ...ts() },
    { id: 'slv_4', staffId: 'stf_017', type: 'Earned', from: addDays(DEMO_TODAY_ISO, 10), to: addDays(DEMO_TODAY_ISO, 14), days: 5, reason: 'Travel', status: 'Pending', approvalId: 'apr_8', ...ts() },
    { id: 'slv_5', staffId: 'stf_004', type: 'Sick', from: addDays(DEMO_TODAY_ISO, -12), to: addDays(DEMO_TODAY_ISO, -11), days: 2, reason: 'Viral fever', status: 'Approved', ...ts() },
  ];
  return { attendance, leaves };
}
