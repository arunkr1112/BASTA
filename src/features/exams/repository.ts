import type { Exam, ExamSchedule, GradeBand, Mark, Reevaluation, StudentResult } from '@/features/exams/types';
import type { CreateInput } from '@/services/local/crud';

export interface MarksEntryStatus {
  examId: string;
  sectionId: string;
  subjectId: string;
  teacherId?: string;
  entered: number;
  total: number;
  locked: boolean;
}

export interface ExamsRepository {
  listExams(): Promise<Exam[]>;
  getExam(id: string): Promise<Exam>;
  createExam(input: CreateInput<Exam>): Promise<Exam>;
  updateExam(id: string, patch: Partial<CreateInput<Exam>>): Promise<Exam>;
  removeExam(id: string): Promise<void>;

  listSchedule(examId: string): Promise<ExamSchedule[]>;
  upsertSchedule(input: CreateInput<ExamSchedule> & { id?: string }): Promise<ExamSchedule>;

  grades(): Promise<GradeBand[]>;
  updateGrades(bands: GradeBand[]): Promise<GradeBand[]>;
  gradeFor(percent: number): Promise<string>;

  marks(examId: string, sectionId: string, subjectId?: string): Promise<Mark[]>;
  saveMarks(examId: string, sectionId: string, subjectId: string, entries: { studentId: string; marks: number | null; absent: boolean }[]): Promise<Mark[]>;
  lockMarks(examId: string, sectionId: string, subjectId: string): Promise<void>;
  entryStatus(examId: string): Promise<MarksEntryStatus[]>;
  publish(examId: string): Promise<Exam>;

  results(examId: string, sectionId?: string): Promise<StudentResult[]>;
  studentResults(studentId: string): Promise<StudentResult[]>;
  subjectAverages(examId: string): Promise<{ subjectId: string; average: number; passRate: number }[]>;

  listReevaluations(): Promise<Reevaluation[]>;
  requestReevaluation(input: Omit<CreateInput<Reevaluation>, 'status' | 'oldMarks' | 'newMarks'>): Promise<Reevaluation>;
  resolveReevaluation(id: string, newMarks: number | null, status: 'Resolved' | 'Rejected'): Promise<Reevaluation>;
}
