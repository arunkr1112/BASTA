import type { SchoolClass, Section, Subject, SubjectMapping } from '@/features/academics/types';
import type { Exam, ExamSchedule, ExamsState, GradeBand, Mark } from '@/features/exams/types';
import type { Student } from '@/features/students/types';
import { createSeedRng, ts } from '@/mocks/seed/context';

export function seedGrades(): GradeBand[] {
  return [
    { grade: 'A1', min: 91, max: 100, description: 'Outstanding', points: 10 },
    { grade: 'A2', min: 81, max: 90, description: 'Excellent', points: 9 },
    { grade: 'B1', min: 71, max: 80, description: 'Very good', points: 8 },
    { grade: 'B2', min: 61, max: 70, description: 'Good', points: 7 },
    { grade: 'C1', min: 51, max: 60, description: 'Above average', points: 6 },
    { grade: 'C2', min: 41, max: 50, description: 'Average', points: 5 },
    { grade: 'D', min: 33, max: 40, description: 'Needs improvement', points: 4 },
    { grade: 'E', min: 0, max: 32, description: 'Unsatisfactory', points: 0 },
  ];
}

export function seedExams(classes: SchoolClass[], sections: Section[], subjects: Subject[], mappings: SubjectMapping[], students: Student[]): ExamsState {
  const rng = createSeedRng(43);
  const allClassIds = classes.map((c) => c.id);
  const exams: Exam[] = [
    { id: 'ex_ut1', name: 'Unit Test 1', termId: 'term_1', weightage: 10, maxMarks: 25, classIds: allClassIds, startDate: '2026-07-20', endDate: '2026-07-25', status: 'Published', hallTicketsIssued: false, ...ts() },
    { id: 'ex_hy', name: 'Half-yearly', termId: 'term_1', weightage: 40, maxMarks: 100, classIds: allClassIds, startDate: '2026-09-21', endDate: '2026-09-30', status: 'Published', hallTicketsIssued: true, ...ts() },
    { id: 'ex_ut2', name: 'Unit Test 2', termId: 'term_2', weightage: 10, maxMarks: 25, classIds: allClassIds, startDate: '2026-12-01', endDate: '2026-12-06', status: 'Marks entry', hallTicketsIssued: false, ...ts() },
    { id: 'ex_annual', name: 'Annual', termId: 'term_2', weightage: 40, maxMarks: 100, classIds: allClassIds, startDate: '2027-03-08', endDate: '2027-03-20', status: 'Scheduled', hallTicketsIssued: false, ...ts() },
  ];

  const scholastic = subjects.filter((s) => s.type === 'Scholastic');
  const schedule: ExamSchedule[] = [];
  let sn = 1;
  for (const ex of exams) {
    for (const cls of classes) {
      const subs = scholastic.filter((s) => s.classIds.includes(cls.id));
      subs.forEach((sub, i) => {
        const d = new Date(ex.startDate + 'T00:00:00');
        d.setDate(d.getDate() + i);
        if (d.getDay() === 0) d.setDate(d.getDate() + 1);
        schedule.push({ id: `es_${sn++}`, examId: ex.id, classId: cls.id, subjectId: sub.id, date: d.toISOString().slice(0, 10), startTime: '09:00', durationMins: ex.maxMarks >= 100 ? 180 : 90, roomId: sections.find((s) => s.classId === cls.id)?.roomId, ...ts() });
      });
    }
  }

  // Per-student ability drives consistent results across exams.
  const ability = new Map<string, number>();
  for (const s of students) ability.set(s.id, 0.45 + rng.next() * 0.5);

  const marks: Mark[] = [];
  let mn = 1;
  const enteredFor = (examId: string) => {
    if (examId === 'ex_annual') return false;
    if (examId === 'ex_ut2') return rng.chance(0.6); // partially entered
    return true;
  };
  for (const ex of exams) {
    if (ex.id === 'ex_annual') continue;
    for (const sec of sections) {
      const entered = enteredFor(ex.id);
      if (!entered) continue;
      const kids = students.filter((s) => s.sectionId === sec.id);
      const secMaps = mappings.filter((m) => m.sectionId === sec.id && scholastic.some((s) => s.id === m.subjectId));
      for (const k of kids) {
        for (const m of secMaps) {
          const absent = rng.chance(0.015);
          const base = ability.get(k.id)! + (rng.next() - 0.5) * 0.25;
          const pct = Math.max(0.12, Math.min(0.99, base));
          marks.push({
            id: `mk_${mn++}`,
            examId: ex.id,
            studentId: k.id,
            sectionId: sec.id,
            subjectId: m.subjectId,
            marks: absent ? null : Math.round(pct * ex.maxMarks),
            maxMarks: ex.maxMarks,
            absent,
            enteredBy: m.teacherId ?? 'stf_003',
            locked: ex.status === 'Published',
            ...ts(),
          });
        }
      }
    }
  }

  return {
    exams,
    schedule,
    grades: seedGrades(),
    marks,
    reevaluations: [
      { id: 'rev_1', examId: 'ex_hy', studentId: 'stu_045', subjectId: 'sub_mat', reason: 'Totalling error suspected', status: 'Requested', oldMarks: 64, ...ts() },
      { id: 'rev_2', examId: 'ex_hy', studentId: 'stu_092', subjectId: 'sub_sci', reason: 'Unchecked answer on page 3', status: 'Resolved', oldMarks: 58, newMarks: 63, ...ts() },
    ],
    passPercent: 33,
  };
}
