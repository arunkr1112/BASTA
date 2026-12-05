import type { Role } from '@/types/auth';

export interface DemoUser {
  id: string;
  name: string;
  roles: Role[];
  designation?: string;
  department?: string;
  /** Linked domain records (populated by seed data in Phase 2) */
  staffId?: string;
  studentId?: string;
  parentId?: string;
  hint: string;
}

/**
 * Demo personas available on the login screen. Stable ids are referenced by
 * seed data (staff, students, parents) so each persona sees "their" records.
 */
export const DEMO_USERS: DemoUser[] = [
  {
    id: 'usr_admin',
    name: 'Admin',
    roles: ['admin'],
    designation: 'Administrator',
    department: 'Administration',
    hint: 'Everything: setup, operations, settings.',
  },
  {
    id: 'usr_principal',
    name: 'Dr. Anita Sharma',
    roles: ['principal'],
    designation: 'Principal',
    department: 'Administration',
    staffId: 'stf_001',
    hint: 'Approvals, staff cover, academic and fee overview.',
  },
  {
    id: 'usr_teacher',
    name: 'Priya Singh',
    roles: ['teacher', 'librarian'],
    designation: 'PRT',
    department: 'Teaching',
    staffId: 'stf_003',
    hint: 'Class teacher of 1-A who also runs the library. Two roles — switch from the menu.',
  },
  {
    id: 'usr_accountant',
    name: 'Sanjay Kumar',
    roles: ['accountant'],
    designation: 'Accountant',
    department: 'Accounts',
    staffId: 'stf_010',
    hint: 'Fee counter, dues, receipts and day-end.',
  },
  {
    id: 'usr_frontoffice',
    name: 'Kavita Joshi',
    roles: ['frontoffice'],
    designation: 'Front Office Executive',
    department: 'Administration',
    staffId: 'stf_011',
    hint: 'Enquiries, admissions, visitors and gate passes.',
  },
  {
    id: 'usr_transport',
    name: 'Alok Pandey',
    roles: ['transport'],
    designation: 'Transport In-charge',
    department: 'Transport',
    staffId: 'stf_012',
    hint: 'Routes, vehicles, allocation and live tracking.',
  },
  {
    id: 'usr_librarian',
    name: 'Meera Nair',
    roles: ['librarian'],
    designation: 'Librarian',
    department: 'Library',
    staffId: 'stf_013',
    hint: 'Catalogue, issue and return, fines.',
  },
  {
    id: 'usr_parent',
    name: 'Rohit Sharma',
    roles: ['parent'],
    parentId: 'par_001',
    hint: "Parent of Aarav (Class 1-A). Phone-style app.",
  },
  {
    id: 'usr_student',
    name: 'Aarav Sharma',
    roles: ['student'],
    studentId: 'stu_001',
    hint: 'Class 1-A. Timetable, homework and results.',
  },
  {
    id: 'usr_driver',
    name: 'Ramesh Prasad',
    roles: ['driver'],
    designation: 'Driver',
    department: 'Transport',
    staffId: 'stf_014',
    hint: 'Route 1. Vehicle check, trip and SOS.',
  },
];

export function findDemoUser(id: string): DemoUser | undefined {
  return DEMO_USERS.find((u) => u.id === id);
}
