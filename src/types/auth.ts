export const ROLES = [
  'admin',
  'principal',
  'teacher',
  'accountant',
  'frontoffice',
  'transport',
  'librarian',
  'parent',
  'student',
  'driver',
] as const;

export type Role = (typeof ROLES)[number];

export type Shell = 'desktop' | 'mobile';

export interface RoleMeta {
  id: Role;
  label: string;
  description: string;
  shell: Shell;
  /** Route the role lands on after login */
  home: string;
}

export const ROLE_META: Record<Role, RoleMeta> = {
  admin: {
    id: 'admin',
    label: 'Admin',
    description: 'Full access to setup, operations and settings.',
    shell: 'desktop',
    home: '/dashboard',
  },
  principal: {
    id: 'principal',
    label: 'Principal',
    description: 'Approvals, staff, academics and management dashboards.',
    shell: 'desktop',
    home: '/dashboard',
  },
  teacher: {
    id: 'teacher',
    label: 'Teacher',
    description: 'Attendance, marks, homework and class communication.',
    shell: 'mobile',
    home: '/teacher',
  },
  accountant: {
    id: 'accountant',
    label: 'Accountant',
    description: 'Fee collection, dues, receipts and financial reports.',
    shell: 'desktop',
    home: '/finance/collect',
  },
  frontoffice: {
    id: 'frontoffice',
    label: 'Front Office',
    description: 'Enquiries, admissions, visitors and gate passes.',
    shell: 'desktop',
    home: '/admissions',
  },
  transport: {
    id: 'transport',
    label: 'Transport In-charge',
    description: 'Routes, vehicles, allocation and live tracking.',
    shell: 'desktop',
    home: '/transport/routes',
  },
  librarian: {
    id: 'librarian',
    label: 'Librarian',
    description: 'Catalogue, issue and return, members and fines.',
    shell: 'desktop',
    home: '/library',
  },
  parent: {
    id: 'parent',
    label: 'Parent',
    description: "Child's attendance, results, fees and notices.",
    shell: 'mobile',
    home: '/parent',
  },
  student: {
    id: 'student',
    label: 'Student',
    description: 'Timetable, homework, results and notices.',
    shell: 'mobile',
    home: '/student',
  },
  driver: {
    id: 'driver',
    label: 'Driver',
    description: 'Assigned route, vehicle check, trip and SOS.',
    shell: 'mobile',
    home: '/driver',
  },
};

/** A demo identity: the person using the app. Carries one or more roles. */
export interface SessionUser {
  id: string;
  name: string;
  roles: Role[];
  /** The role currently driving navigation and layout */
  activeRole: Role;
  /** Optional linkage to a domain record (staffId, studentId, parentId) */
  staffId?: string;
  studentId?: string;
  parentId?: string;
}
