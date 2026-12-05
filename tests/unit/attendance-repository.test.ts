import { describe, expect, it } from 'vitest';

import { LocalAttendanceRepository } from '@/services/local/local-attendance-repository';
import { LocalStudentsRepository } from '@/services/local/local-students-repository';

describe('LocalAttendanceRepository', () => {
  it('marks a day for a section and upserts on re-mark', async () => {
    const repo = new LocalAttendanceRepository();
    const students = await new LocalStudentsRepository().list({ sectionId: 'sec_4a' });
    const date = '2026-12-06';
    const first = await repo.markDay('sec_4a', date, students.map((s, i) => ({ studentId: s.id, status: i === 0 ? 'Absent' : 'Present' })));
    expect(first).toHaveLength(students.length);
    expect(first[0]?.parentNotified).toBe(true);

    const again = await repo.markDay('sec_4a', date, [{ studentId: students[0]!.id, status: 'Present' }]);
    expect(again[0]?.id).toBe(first[0]?.id);
    const day = await repo.getDay('sec_4a', date);
    expect(day).toHaveLength(students.length);
    expect(day.find((r) => r.studentId === students[0]!.id)?.status).toBe('Present');
  });

  it('summarises sections for a date and students over the window', async () => {
    const repo = new LocalAttendanceRepository();
    const summaries = await repo.sectionSummaries('2026-12-05');
    expect(summaries.length).toBeGreaterThan(10);
    const marked = summaries.filter((s) => s.marked);
    expect(marked.length).toBeGreaterThan(0);
    for (const s of marked) expect(s.present + s.absent + s.leave).toBeLessThanOrEqual(s.total + s.late);

    const me = await repo.studentSummary('stu_001');
    expect(me.workingDays).toBeGreaterThan(5);
    expect(me.percent).toBeGreaterThanOrEqual(0);
    expect(me.percent).toBeLessThanOrEqual(100);
  });

  it('finds chronic absentees below the threshold', async () => {
    const repo = new LocalAttendanceRepository();
    const chronic = await repo.chronicAbsentees(75);
    expect(chronic.every((c) => c.percent < 75)).toBe(true);
    expect(chronic.length).toBeGreaterThan(0);
  });
});
