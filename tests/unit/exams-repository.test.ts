import { describe, expect, it } from 'vitest';

import { LocalExamsRepository } from '@/services/local/local-exams-repository';
import { LocalStudentsRepository } from '@/services/local/local-students-repository';

describe('LocalExamsRepository', () => {
  it('computes ranked results for a section with grades', async () => {
    const repo = new LocalExamsRepository();
    const results = await repo.results('ex_hy', 'sec_4a');
    expect(results.length).toBe(8);
    expect(results[0]!.rank).toBe(1);
    expect(results[0]!.percent).toBeGreaterThanOrEqual(results[1]!.percent);
    expect(results.every((r) => r.grade.length > 0)).toBe(true);
  });

  it('saves marks with validation and refuses edits on published exams', async () => {
    const repo = new LocalExamsRepository();
    const students = await new LocalStudentsRepository().list({ sectionId: 'sec_4a' });
    await expect(repo.saveMarks('ex_hy', 'sec_4a', 'sub_eng', [{ studentId: students[0]!.id, marks: 50, absent: false }])).rejects.toThrow(/published|locked/i);
    await expect(repo.saveMarks('ex_ut2', 'sec_4a', 'sub_eng', [{ studentId: students[0]!.id, marks: 99, absent: false }])).rejects.toThrow(/between/i);
    const saved = await repo.saveMarks('ex_ut2', 'sec_4a', 'sub_eng', students.map((s) => ({ studentId: s.id, marks: 20, absent: false })));
    expect(saved).toHaveLength(students.length);
    const again = await repo.saveMarks('ex_ut2', 'sec_4a', 'sub_eng', [{ studentId: students[0]!.id, marks: 22, absent: false }]);
    expect(again[0]!.id).toBe(saved[0]!.id);
  });

  it('publish requires complete marks entry', async () => {
    const repo = new LocalExamsRepository();
    await expect(repo.publish('ex_annual')).rejects.toThrow(/pending/i);
  });
});
