import type {
  AdmissionDocument,
  DisciplineRecord,
  EarlyPass,
  Guardian,
  HealthHistoryEntry,
  Student,
  StudentDocument,
  StudentFilters,
  StudentLeave,
} from '@/features/students/types';
import type { CreateInput } from '@/services/local/crud';

export interface CreateStudentInput
  extends Omit<CreateInput<Student>, 'admissionNo' | 'guardianIds' | 'rollNo' | 'documentsMissing' | 'admissionDocuments' | 'healthHistory'> {
  rollNo?: number;
  documentsMissing?: string[];
  admissionDocuments?: AdmissionDocument[];
  healthHistory?: HealthHistoryEntry[];
  guardians: Omit<CreateInput<Guardian>, 'studentIds'>[];
}

export interface StudentsRepository {
  list(filters?: StudentFilters): Promise<Student[]>;
  get(id: string): Promise<Student>;
  create(input: CreateStudentInput): Promise<Student>;
  update(id: string, patch: Partial<CreateInput<Student>>): Promise<Student>;
  /** Marks the student as left and frees the roll number; never hard-deletes. */
  markLeft(id: string, reason: string): Promise<Student>;
  nextAdmissionNo(): Promise<string>;
  changeSection(id: string, sectionId: string): Promise<Student>;
  promote(studentIds: string[], toClassId: string, toSectionId: string): Promise<number>;

  listGuardians(filters?: { studentId?: string; search?: string }): Promise<Guardian[]>;
  getGuardian(id: string): Promise<Guardian>;
  upsertGuardian(input: CreateInput<Guardian> & { id?: string }): Promise<Guardian>;
  removeGuardian(id: string): Promise<void>;

  listDocuments(filters?: { studentId?: string; status?: StudentDocument['status'] }): Promise<StudentDocument[]>;
  requestDocument(input: Pick<StudentDocument, 'studentId' | 'type' | 'requestedBy'>): Promise<StudentDocument>;
  updateDocument(id: string, patch: Partial<CreateInput<StudentDocument>>): Promise<StudentDocument>;

  listDiscipline(filters?: { studentId?: string }): Promise<DisciplineRecord[]>;
  createDiscipline(input: CreateInput<DisciplineRecord>): Promise<DisciplineRecord>;
  updateDiscipline(id: string, patch: Partial<CreateInput<DisciplineRecord>>): Promise<DisciplineRecord>;

  listLeaves(filters?: { studentId?: string; status?: StudentLeave['status'] }): Promise<StudentLeave[]>;
  requestLeave(input: Omit<CreateInput<StudentLeave>, 'status' | 'approvalId'>): Promise<StudentLeave>;
  decideLeave(id: string, status: 'Approved' | 'Rejected'): Promise<StudentLeave>;

  listEarlyPasses(date?: string): Promise<EarlyPass[]>;
  issueEarlyPass(input: Omit<CreateInput<EarlyPass>, 'passNo' | 'verifiedAtGate'>): Promise<EarlyPass>;
  verifyEarlyPass(id: string): Promise<EarlyPass>;
}
