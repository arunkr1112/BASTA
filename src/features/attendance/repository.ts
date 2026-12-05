import type {
  AttendanceRecord,
  AttendanceRules,
  AttendanceStatus,
  SectionDaySummary,
  StudentAttendanceSummary,
} from '@/features/attendance/types';

export interface AttendanceRepository {
  getDay(sectionId: string, date: string): Promise<AttendanceRecord[]>;
  markDay(sectionId: string, date: string, entries: { studentId: string; status: AttendanceStatus; remark?: string }[]): Promise<AttendanceRecord[]>;
  sectionSummaries(date: string): Promise<SectionDaySummary[]>;
  studentSummary(studentId: string, from?: string, to?: string): Promise<StudentAttendanceSummary>;
  listForStudent(studentId: string): Promise<AttendanceRecord[]>;
  /** Students below the given percentage over the stored window. */
  chronicAbsentees(thresholdPercent?: number): Promise<StudentAttendanceSummary[]>;
  /** Overall percent per section over the stored window. */
  sectionPercents(): Promise<{ sectionId: string; percent: number }[]>;
  dailyTrend(days?: number): Promise<{ date: string; percent: number; present: number; total: number }[]>;
  rules(): Promise<AttendanceRules>;
  updateRules(patch: Partial<AttendanceRules>): Promise<AttendanceRules>;
  workingDates(): Promise<string[]>;
}
