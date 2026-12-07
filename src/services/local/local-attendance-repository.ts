import type { AttendanceRepository, AttendanceTrendPoint, CancellationFilter } from '@/features/attendance/repository';
import {
  attendanceStateSchema,
  type AttendanceCancellation,
  type AttendanceRecord,
  type AttendanceRules,
  type AttendanceState,
  type AttendanceStatus,
  type SectionDaySummary,
  type StudentAttendanceSummary,
} from '@/features/attendance/types';
import { newId } from '@/lib/id';
import { getSeed } from '@/mocks/seed';
import { createRng } from '@/mocks/rng';
import { currentActor } from '@/services/actor';
import { academicsStore } from '@/services/local/local-academics-repository';
import { logAudit } from '@/services/local/local-audit-repository';
import { studentsStore } from '@/services/local/local-students-repository';
import { stamp, touch } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const attendanceStore = createLocalStore<AttendanceState>({
  name: 'attendance',
  // v2 adds `cancellations`.
  version: 2,
  schema: attendanceStateSchema,
  seed: () => getSeed().attendance,
});

/** Deterministic numeric seed from an ISO date string, for stable "random" synthesis. */
function dateSeed(iso: string): number {
  let h = 0;
  for (let i = 0; i < iso.length; i++) h = (h * 31 + iso.charCodeAt(i)) >>> 0;
  return h;
}

/** Working days (Mon–Sat) between two ISO dates, inclusive. */
function workingDaysBetween(from: string, to: string): string[] {
  const days: string[] = [];
  if (!from || !to || from > to) return days;
  let cursor = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  while (cursor.getTime() <= end.getTime()) {
    if (cursor.getDay() !== 0) days.push(cursor.toISOString().slice(0, 10));
    cursor = new Date(cursor.getTime() + 86_400_000);
  }
  return days;
}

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

  async dailyTrendRange(from: string, to: string): Promise<AttendanceTrendPoint[]> {
    const records = attendanceStore.read().records;
    const totalRoster = studentsStore.read().students.filter((st) => st.status === 'Active').length;
    const days = workingDaysBetween(from, to);
    return days.map((date) => {
      const recs = records.filter((r) => r.date === date);
      if (recs.length > 0) {
        const present = recs.filter((r) => r.status === 'Present' || r.status === 'Late' || r.status === 'Half day').length;
        return { date, present, total: recs.length, percent: Math.round((present / recs.length) * 100) };
      }
      // No real records for this day (outside the recorded window) — synthesize a
      // plausible, deterministic value so the trend still varies across the range.
      const rng = createRng(dateSeed(date));
      const wave = Math.sin(dateSeed(date.slice(0, 7)) % 7) * 4;
      const percent = Math.max(55, Math.min(99, Math.round(88 + wave + (rng.next() * 14 - 7))));
      const total = totalRoster;
      const present = total ? Math.round((percent / 100) * total) : 0;
      return { date, present, total, percent: total ? percent : 0 };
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

  async cancellations(filter?: CancellationFilter): Promise<AttendanceCancellation[]> {
    const all = attendanceStore.read().cancellations;
    return all
      .filter(
        (c) =>
          (!filter?.sectionId || c.sectionId === filter.sectionId) &&
          (!filter?.date || c.date === filter.date) &&
          (!filter?.from || c.date >= filter.from) &&
          (!filter?.to || c.date <= filter.to),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  async cancelSession(input: { sectionId: string; date: string; subjectId?: string; reason: string }): Promise<AttendanceCancellation> {
    const s = attendanceStore.read();
    const actor = currentActor();
    const existing = s.cancellations.find((c) => c.sectionId === input.sectionId && c.date === input.date);
    const record: AttendanceCancellation = existing
      ? touch(existing, { subjectId: input.subjectId, reason: input.reason, markedBy: actor.id })
      : (stamp({ sectionId: input.sectionId, date: input.date, subjectId: input.subjectId, reason: input.reason, markedBy: actor.id }, newId('attcxl')) as AttendanceCancellation);
    const others = s.cancellations.filter((c) => !(c.sectionId === input.sectionId && c.date === input.date));
    attendanceStore.write({ ...s, cancellations: [...others, record] });
    logAudit('Attendance', 'Class cancelled', `${input.sectionId} · ${input.date} · ${input.reason}`);
    return record;
  }

  async removeCancellation(sectionId: string, date: string): Promise<void> {
    const s = attendanceStore.read();
    attendanceStore.write({ ...s, cancellations: s.cancellations.filter((c) => !(c.sectionId === sectionId && c.date === date)) });
    logAudit('Attendance', 'Cancellation removed', `${sectionId} · ${date}`);
  }
}
