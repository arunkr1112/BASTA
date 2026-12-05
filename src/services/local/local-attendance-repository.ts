import type { AttendanceRepository } from '@/features/attendance/repository';
import {
  attendanceStateSchema,
  type AttendanceRecord,
  type AttendanceRules,
  type AttendanceState,
  type AttendanceStatus,
  type SectionDaySummary,
  type StudentAttendanceSummary,
} from '@/features/attendance/types';
import { newId } from '@/lib/id';
import { getSeed } from '@/mocks/seed';
import { currentActor } from '@/services/actor';
import { academicsStore } from '@/services/local/local-academics-repository';
import { logAudit } from '@/services/local/local-audit-repository';
import { studentsStore } from '@/services/local/local-students-repository';
import { stamp, touch } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const attendanceStore = createLocalStore<AttendanceState>({
  name: 'attendance',
  version: 1,
  schema: attendanceStateSchema,
  seed: () => getSeed().attendance,
});

function summarize(records: AttendanceRecord[], studentId: string, workingDays: number): StudentAttendanceSummary {
  const present = records.filter((r) => r.status === 'Present' || r.status === 'Late' || r.status === 'Half day').length;
  const absent = records.filter((r) => r.status === 'Absent').length;
  const late = records.filter((r) => r.status === 'Late').length;
  const leave = records.filter((r) => r.status === 'Leave').length;
  const counted = Math.max(workingDays, records.length);
  return { studentId, workingDays: counted, present, absent, late, leave, percent: counted ? Math.round((present / counted) * 100) : 0 };
}

export class LocalAttendanceRepository implements AttendanceRepository {
  async getDay(sectionId: string, date: string) {
    return attendanceStore.read().records.filter((r) => r.sectionId === sectionId && r.date === date);
  }

  async markDay(sectionId: string, date: string, entries: { studentId: string; status: AttendanceStatus; remark?: string }[]) {
    const s = attendanceStore.read();
    const existing = new Map(s.records.filter((r) => r.sectionId === sectionId && r.date === date).map((r) => [r.studentId, r]));
    const actor = currentActor();
    const saved = entries.map((e) => {
      const prev = existing.get(e.studentId);
      const base = { studentId: e.studentId, sectionId, date, status: e.status, markedBy: actor.id, remark: e.remark, parentNotified: e.status === 'Absent' };
      return prev ? touch(prev, base) : (stamp(base, newId('att')) as AttendanceRecord);
    });
    const savedIds = new Set(saved.map((x) => x.studentId));
    const others = s.records.filter((r) => !(r.sectionId === sectionId && r.date === date && savedIds.has(r.studentId)));
    attendanceStore.write({ ...s, records: [...others, ...saved] });
    const absent = saved.filter((x) => x.status === 'Absent').length;
    logAudit('Attendance', 'Attendance marked', `${sectionId} · ${date} · ${saved.length - absent} present, ${absent} absent`);
    return saved;
  }

  async sectionSummaries(date: string): Promise<SectionDaySummary[]> {
    const sections = academicsStore.read().sections;
    const students = studentsStore.read().students.filter((st) => st.status === 'Active');
    const records = attendanceStore.read().records.filter((r) => r.date === date);
    return sections.map((sec) => {
      const total = students.filter((st) => st.sectionId === sec.id).length;
      const recs = records.filter((r) => r.sectionId === sec.id);
      return {
        sectionId: sec.id,
        date,
        total,
        present: recs.filter((r) => r.status === 'Present' || r.status === 'Late' || r.status === 'Half day').length,
        absent: recs.filter((r) => r.status === 'Absent').length,
        late: recs.filter((r) => r.status === 'Late').length,
        leave: recs.filter((r) => r.status === 'Leave').length,
        marked: recs.length > 0,
      };
    });
  }

  async workingDates() {
    return [...new Set(attendanceStore.read().records.map((r) => r.date))].sort();
  }

  async studentSummary(studentId: string, from?: string, to?: string) {
    const all = attendanceStore.read().records.filter((r) => r.studentId === studentId).filter((r) => (!from || r.date >= from) && (!to || r.date <= to));
    const dates = (await this.workingDates()).filter((d) => (!from || d >= from) && (!to || d <= to));
    return summarize(all, studentId, dates.length);
  }

  async listForStudent(studentId: string) {
    return attendanceStore.read().records.filter((r) => r.studentId === studentId).sort((a, b) => b.date.localeCompare(a.date));
  }

  async chronicAbsentees(thresholdPercent = 75) {
    const students = studentsStore.read().students.filter((st) => st.status === 'Active');
    const records = attendanceStore.read().records;
    const days = (await this.workingDates()).length;
    const byStudent = new Map<string, AttendanceRecord[]>();
    for (const r of records) {
      const arr = byStudent.get(r.studentId) ?? [];
      arr.push(r);
      byStudent.set(r.studentId, arr);
    }
    return students
      .map((st) => summarize(byStudent.get(st.id) ?? [], st.id, days))
      .filter((s) => s.percent < thresholdPercent)
      .sort((a, b) => a.percent - b.percent);
  }

  async sectionPercents() {
    const records = attendanceStore.read().records;
    const bySec = new Map<string, { p: number; t: number }>();
    for (const r of records) {
      const agg = bySec.get(r.sectionId) ?? { p: 0, t: 0 };
      agg.t++;
      if (r.status === 'Present' || r.status === 'Late' || r.status === 'Half day') agg.p++;
      bySec.set(r.sectionId, agg);
    }
    return [...bySec.entries()].map(([sectionId, { p, t }]) => ({ sectionId, percent: t ? Math.round((p / t) * 100) : 0 }));
  }

  async dailyTrend(days = 14) {
    const records = attendanceStore.read().records;
    const dates = (await this.workingDates()).slice(-days);
    return dates.map((date) => {
      const recs = records.filter((r) => r.date === date);
      const present = recs.filter((r) => r.status === 'Present' || r.status === 'Late' || r.status === 'Half day').length;
      return { date, present, total: recs.length, percent: recs.length ? Math.round((present / recs.length) * 100) : 0 };
    });
  }

  async rules() {
    return attendanceStore.read().rules;
  }

  async updateRules(patch: Partial<AttendanceRules>) {
    const next = attendanceStore.update((s) => ({ ...s, rules: { ...s.rules, ...patch } }));
    logAudit('Settings', 'Attendance rules updated', Object.keys(patch).join(', '));
    return next.rules;
  }
}
