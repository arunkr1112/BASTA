import type {
  AttendanceCancellation,
  AttendanceRecord,
  AttendanceRules,
  AttendanceStatus,
  SectionDaySummary,
  StudentAttendanceSummary,
} from '@/features/attendance/types';

export interface AttendanceTrendPoint {
  date: string;
  percent: number;
  present: number;
  total: number;
}

export interface CancellationFilter {
  sectionId?: string;
  date?: string;
  from?: string;
  to?: string;
}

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
  dailyTrend(days?: number): Promise<AttendanceTrendPoint[]>;
  /**
   * School-wide attendance percentage for every working day in [from, to].
   * Days without real marked records are synthesized deterministically so the
   * trend still varies plausibly outside the recorded window.
   */
  dailyTrendRange(from: string, to: string): Promise<AttendanceTrendPoint[]>;
  rules(): Promise<AttendanceRules>;
  updateRules(patch: Partial<AttendanceRules>): Promise<AttendanceRules>;
  workingDates(): Promise<string[]>;
  /** Whole sessions marked cancelled instead of taken, optionally filtered. */
  cancellations(filter?: CancellationFilter): Promise<AttendanceCancellation[]>;
  /** Marks a section's session on a date as cancelled, with a required reason. Idempotent per section+date. */
  cancelSession(input: { sectionId: string; date: string; subjectId?: string; reason: string }): Promise<AttendanceCancellation>;
  /** Reverses a cancellation, letting the session be marked normally again. */
  removeCancellation(sectionId: string, date: string): Promise<void>;
}
