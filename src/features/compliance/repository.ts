import type { Certificate, ComplianceStats, GovReturn, Inspection, RteSummary, UdiseCompleteness } from '@/features/compliance/types';
import type { CreateInput } from '@/services/local/crud';

export interface ComplianceRepository {
  listCertificates(filters?: { type?: Certificate['type'] }): Promise<Certificate[]>;
  upsertCertificate(input: CreateInput<Certificate> & { id?: string }): Promise<Certificate>;
  removeCertificate(id: string): Promise<void>;

  listReturns(): Promise<GovReturn[]>;
  upsertReturn(input: CreateInput<GovReturn> & { id?: string }): Promise<GovReturn>;
  markSubmitted(id: string, reference: string): Promise<GovReturn>;

  listInspections(): Promise<Inspection[]>;
  upsertInspection(input: CreateInput<Inspection> & { id?: string }): Promise<Inspection>;

  udiseCompleteness(): Promise<UdiseCompleteness>;
  rteSummary(): Promise<RteSummary>;
  /** Simulated: builds the UDISE+ export rows and logs it. */
  exportUdise(): Promise<{ rows: number; fileName: string }>;
  stats(): Promise<ComplianceStats>;
}
