import type { AdmissionsState, Enquiry, EnquiryStage, SeatMatrixRow } from '@/features/admissions/types';
import type { CreateInput } from '@/services/local/crud';

export interface EnquiryFilters {
  search?: string;
  stage?: EnquiryStage;
  classId?: string;
  source?: Enquiry['source'];
  followUpDue?: boolean;
}

export interface AdmissionsRepository {
  list(filters?: EnquiryFilters): Promise<Enquiry[]>;
  get(id: string): Promise<Enquiry>;
  create(input: Omit<CreateInput<Enquiry>, 'enquiryNo' | 'history' | 'stage'> & { stage?: EnquiryStage }): Promise<Enquiry>;
  update(id: string, patch: Partial<CreateInput<Enquiry>>): Promise<Enquiry>;
  moveStage(id: string, stage: EnquiryStage, note?: string): Promise<Enquiry>;
  /** Creates the student and guardian records and marks the enquiry admitted. */
  convertToStudent(id: string, sectionId: string): Promise<{ enquiry: Enquiry; studentId: string }>;
  seatMatrix(): Promise<(SeatMatrixRow & { enrolled: number; offered: number; available: number })[]>;
  updateSeatMatrix(rows: SeatMatrixRow[]): Promise<AdmissionsState['seatMatrix']>;
}
