import type { AcademicsRepository } from '@/features/academics/repository';
import type { AccessRepository } from '@/features/access/repository';
import type { AdmissionsRepository } from '@/features/admissions/repository';
import type { ApprovalsRepository } from '@/features/approvals/repository';
import type { AttendanceRepository } from '@/features/attendance/repository';
import type { AuditRepository } from '@/features/audit/repository';
import type { ExamsRepository } from '@/features/exams/repository';
import type { FeesRepository } from '@/features/fees/repository';
import type { SchoolRepository } from '@/features/school/repository';
import type { StaffRepository } from '@/features/staff/repository';
import type { StudentsRepository } from '@/features/students/repository';
import type { TransportRepository } from '@/features/transport/repository';
import type { LibraryRepository } from '@/features/library/repository';
import type { InventoryRepository } from '@/features/inventory/repository';
import type { HostelRepository } from '@/features/hostel/repository';
import { LocalLibraryRepository } from '@/services/local/local-library-repository';
import { LocalInventoryRepository } from '@/services/local/local-inventory-repository';
import { LocalHostelRepository } from '@/services/local/local-hostel-repository';
import type { HealthRepository } from '@/features/health/repository';
import type { CommunicationRepository } from '@/features/communication/repository';
import type { ComplianceRepository } from '@/features/compliance/repository';
import type { SettingsRepository } from '@/features/settings/repository';
import { LocalHealthRepository } from '@/services/local/local-health-repository';
import { LocalCommunicationRepository } from '@/services/local/local-communication-repository';
import { LocalComplianceRepository } from '@/services/local/local-compliance-repository';
import { LocalSettingsRepository } from '@/services/local/local-settings-repository';
import { LocalAcademicsRepository } from '@/services/local/local-academics-repository';
import { LocalAccessRepository } from '@/services/local/local-access-repository';
import { LocalAdmissionsRepository } from '@/services/local/local-admissions-repository';
import { LocalApprovalsRepository } from '@/services/local/local-approvals-repository';
import { LocalAttendanceRepository } from '@/services/local/local-attendance-repository';
import { LocalAuditRepository } from '@/services/local/local-audit-repository';
import { LocalExamsRepository } from '@/services/local/local-exams-repository';
import { LocalFeesRepository } from '@/services/local/local-fees-repository';
import { LocalSchoolRepository } from '@/services/local/local-school-repository';
import { LocalStaffRepository } from '@/services/local/local-staff-repository';
import { LocalStudentsRepository } from '@/services/local/local-students-repository';
import { LocalTransportRepository } from '@/services/local/local-transport-repository';

/**
 * The full set of data-access interfaces the UI depends on.
 * Swap `createLocalRepositories` for an API-backed factory when the
 * Spring Boot backend is available; pages and hooks stay unchanged.
 */
export interface Repositories {
  access: AccessRepository;
  audit: AuditRepository;
  school: SchoolRepository;
  academics: AcademicsRepository;
  staff: StaffRepository;
  students: StudentsRepository;
  admissions: AdmissionsRepository;
  attendance: AttendanceRepository;
  fees: FeesRepository;
  exams: ExamsRepository;
  approvals: ApprovalsRepository;
  transport: TransportRepository;
  library: LibraryRepository;
  inventory: InventoryRepository;
  hostel: HostelRepository;
  health: HealthRepository;
  communication: CommunicationRepository;
  compliance: ComplianceRepository;
  settings: SettingsRepository;
}

export function createLocalRepositories(): Repositories {
  return {
    access: new LocalAccessRepository(),
    audit: new LocalAuditRepository(),
    school: new LocalSchoolRepository(),
    academics: new LocalAcademicsRepository(),
    staff: new LocalStaffRepository(),
    students: new LocalStudentsRepository(),
    admissions: new LocalAdmissionsRepository(),
    attendance: new LocalAttendanceRepository(),
    fees: new LocalFeesRepository(),
    exams: new LocalExamsRepository(),
    approvals: new LocalApprovalsRepository(),
    transport: new LocalTransportRepository(),
    library: new LocalLibraryRepository(),
    inventory: new LocalInventoryRepository(),
    hostel: new LocalHostelRepository(),
    health: new LocalHealthRepository(),
    communication: new LocalCommunicationRepository(),
    compliance: new LocalComplianceRepository(),
    settings: new LocalSettingsRepository(),
  };
}
