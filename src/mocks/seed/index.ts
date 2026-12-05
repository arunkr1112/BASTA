import type { AcademicsState, CalendarEvent, Homework, LessonPlan, OnlineClass, StudyMaterial, Syllabus, TimetableSlot } from '@/features/academics/types';
import type { AdmissionsState } from '@/features/admissions/types';
import type { ApprovalsState } from '@/features/approvals/types';
import type { AttendanceState } from '@/features/attendance/types';
import type { AuditState } from '@/features/audit/types';
import type { ExamsState } from '@/features/exams/types';
import type { FeesState } from '@/features/fees/types';
import type { SchoolProfile } from '@/features/school/types';
import type { StaffState } from '@/features/staff/types';
import type { StudentsState } from '@/features/students/types';
import { closedDates, seedAcademicsBase, seedCalendar } from '@/mocks/seed/academics';
import { seedHomework, seedLessonPlans, seedOnlineClasses, seedStudyMaterials, seedSyllabus } from '@/mocks/seed/academics-content';
import { seedAdmissions } from '@/mocks/seed/admissions';
import { seedAttendance, seedStaffAttendance } from '@/mocks/seed/attendance';
import { seedFees } from '@/mocks/seed/fees';
import { seedExams } from '@/mocks/seed/exams';
import { seedApprovals, seedAudit, seedPayroll, seedStudentExtras } from '@/mocks/seed/misc';
import { seedSchool } from '@/mocks/seed/school';
import { CLASS_TEACHERS, seedStaff } from '@/mocks/seed/staff';
import { seedStudentsAndGuardians } from '@/mocks/seed/students';
import { seedMappings, seedTimetable } from '@/mocks/seed/timetable';
import { seedTransport, type TransportSeed } from '@/mocks/seed/transport';
import { seedLibrary } from '@/mocks/seed/library';
import { seedInventory } from '@/mocks/seed/inventory';
import { seedHostel } from '@/mocks/seed/hostel';
import { seedHealth } from '@/mocks/seed/health';
import { seedCommunication } from '@/mocks/seed/communication';
import { seedCompliance } from '@/mocks/seed/compliance';
import { seedSettings } from '@/mocks/seed/settings';
import type { LibraryState } from '@/features/library/types';
import type { InventoryState } from '@/features/inventory/types';
import type { HostelState } from '@/features/hostel/types';
import type { HealthState } from '@/features/health/types';
import type { CommunicationState } from '@/features/communication/types';
import type { ComplianceState } from '@/features/compliance/types';
import type { SettingsState } from '@/features/settings/types';
import { ts } from '@/mocks/seed/context';

export interface SeedData {
  school: SchoolProfile;
  academics: AcademicsState;
  timetable: TimetableSlot[];
  calendar: CalendarEvent[];
  syllabus: Syllabus[];
  homework: Homework[];
  lessonPlans: LessonPlan[];
  onlineClasses: OnlineClass[];
  studyMaterials: StudyMaterial[];
  staff: StaffState;
  students: StudentsState;
  admissions: AdmissionsState;
  attendance: AttendanceState;
  fees: FeesState;
  exams: ExamsState;
  approvals: ApprovalsState;
  audit: AuditState;
  transport: TransportSeed;
  library: LibraryState;
  inventory: InventoryState;
  hostel: HostelState;
  health: HealthState;
  communication: CommunicationState;
  compliance: ComplianceState;
  settings: SettingsState;
}

let cache: SeedData | null = null;

/**
 * Builds the complete, cross-referenced demo dataset once per session.
 * Deterministic: the same data is produced after a reset.
 */
export function getSeed(): SeedData {
  if (cache) return cache;

  const school = seedSchool();
  const base = seedAcademicsBase();
  const sections = base.sections.map((s) => ({ ...s, classTeacherId: CLASS_TEACHERS[s.id] }));
  const staffList = seedStaff();
  const { students, guardians } = seedStudentsAndGuardians(base.classes, sections);
  const mappings = seedMappings(sections, base.subjects);
  const timetable = seedTimetable(sections, mappings);
  const calendar = seedCalendar();
  const closed = closedDates(calendar);

  const academics: AcademicsState = { ...base, sections, mappings };
  const transport = seedTransport(students, staffList);
  const transportFee = new Map(transport.allocations.map((a) => [a.studentId, a.monthlyFee]));

  const attendance = seedAttendance(students, closed);
  const staffAtt = seedStaffAttendance(staffList, closed);
  const extras = seedStudentExtras(students);
  const fees = seedFees(base.classes, students, transportFee);
  const exams = seedExams(base.classes, sections, base.subjects, mappings, students);

  const staff: StaffState = {
    staff: staffList,
    attendance: staffAtt.attendance,
    leaves: staffAtt.leaves,
    substitutions: [],
    payroll: seedPayroll(staffList),
    vacancies: [
      { id: 'vac_1', title: 'TGT – Science', department: 'Teaching', openings: 1, status: 'Open', deadline: '2026-12-15', ...ts() },
      { id: 'vac_2', title: 'PRT – English', department: 'Teaching', openings: 1, status: 'Interviewing', deadline: '2026-12-10', ...ts() },
      { id: 'vac_3', title: 'Lab Assistant', department: 'Support', openings: 1, status: 'Closed', deadline: '2026-11-20', ...ts() },
    ],
    applicants: [
      { id: 'app_1', vacancyId: 'vac_1', name: 'Priya Nair', qualification: 'M.Sc Physics, B.Ed', experienceYears: 8, mobile: '9811122233', stage: 'Shortlisted', ...ts() },
      { id: 'app_2', vacancyId: 'vac_1', name: 'Amit Saxena', qualification: 'M.Sc Chemistry, B.Ed', experienceYears: 5, mobile: '9811122234', stage: 'Applied', ...ts() },
      { id: 'app_3', vacancyId: 'vac_2', name: 'Sunita Roy', qualification: 'B.A, B.Ed', experienceYears: 3, mobile: '9811122235', stage: 'Interview scheduled', interviewOn: '2026-12-09', ...ts() },
      { id: 'app_4', vacancyId: 'vac_2', name: 'Farah Khan', qualification: 'M.A English, B.Ed', experienceYears: 6, mobile: '9811122236', stage: 'Offered', ...ts() },
    ],
    appraisals: staffList
      .filter((s) => s.isTeaching)
      .map((s, i) => ({
        id: `apz_${i + 1}`,
        staffId: s.id,
        cycle: '2026-27',
        selfReviewDone: i % 3 !== 2,
        managerReviewDone: i % 4 === 0,
        rating: i % 4 === 0 ? [4.2, 3.8, 4.5, 4.0][i % 4] : undefined,
        incrementPct: i % 4 === 0 ? 8 : undefined,
        trainings: i % 2 === 0 ? [{ title: 'NEP 2020 pedagogy workshop', date: '2026-10-12', certificateUploaded: i % 4 === 0 }] : [],
        ...ts(),
      })),
  };

  cache = {
    school,
    academics,
    timetable,
    calendar,
    syllabus: seedSyllabus(base.classes, base.subjects, mappings, sections),
    homework: seedHomework(sections, mappings, students),
    lessonPlans: seedLessonPlans(mappings),
    onlineClasses: seedOnlineClasses(mappings),
    studyMaterials: seedStudyMaterials(),
    staff,
    students: { students, guardians, ...extras },
    admissions: seedAdmissions(base.classes),
    attendance,
    fees,
    exams,
    approvals: { approvals: seedApprovals(students) },
    audit: { events: seedAudit() },
    transport,
    library: seedLibrary(students, staffList),
    inventory: seedInventory(students),
    hostel: seedHostel(students),
    health: seedHealth(students),
    communication: seedCommunication(students, sections, mappings),
    compliance: seedCompliance(),
    settings: seedSettings(),
  };
  return cache;
}
