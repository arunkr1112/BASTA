import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BarChart3,
  BedDouble,
  BookOpen,
  Boxes,
  Bus,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  Coins,
  FileCheck2,
  GraduationCap,
  Home,
  LayoutDashboard,
  Library,
  MessageSquare,
  Settings,
  ShieldCheck,
  Users,
  UserRound,
  Wallet,
  type LucideProps,
} from 'lucide-react';

import type { Permission } from '@/types/access';
import type { Role } from '@/types/auth';

export interface NavItem {
  label: string;
  to: string;
  /** Required permission; omitted means visible to all signed-in users of this shell. */
  permission?: Permission;
  /** Marks a dashboard-type page in the sidebar. */
  dashboard?: boolean;
  /** Match nested routes as active (e.g. /students/:id) */
  end?: boolean;
}

export interface NavGroup {
  id: string;
  label: string;
  icon: LucideIcon;
  items: NavItem[];
}

/**
 * Desktop sidebar navigation, mirrored from the prototype's section structure.
 * Each item is filtered against the user's effective permissions.
 */
export const DESKTOP_NAV: NavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
    items: [
      { label: 'Dashboard', to: '/dashboard', end: true },
      { label: 'Calendar', to: '/calendar' },
      { label: 'Approvals', to: '/approvals', permission: 'approvals:view' },
    ],
  },
  {
    id: 'students',
    label: 'Students',
    icon: Users,
    items: [
      { label: 'Student Dashboard', to: '/students/dashboard', permission: 'students:view', dashboard: true },
      { label: 'Student Directory', to: '/students', permission: 'students:view', end: true },
      { label: 'Admissions', to: '/admissions', permission: 'admissions:view' },
      { label: 'Attendance', to: '/attendance', permission: 'attendance:view' },
      { label: 'Results & Report Cards', to: '/students/results', permission: 'exams:view' },
      { label: 'Fees & Dues', to: '/students/fees', permission: 'fees:view' },
      { label: 'Health Records', to: '/students/health', permission: 'health:view' },
      { label: 'Certificates & ID Cards', to: '/students/documents', permission: 'students:view' },
      { label: 'Discipline & Counselling', to: '/students/discipline', permission: 'students:view' },
      { label: 'Leave & Early Pickup', to: '/students/leave', permission: 'students:view' },
      { label: 'Promotions & Transfers', to: '/students/promotions', permission: 'students:edit' },
    ],
  },
  {
    id: 'staff',
    label: 'Teachers & Staff',
    icon: UserRound,
    items: [
      { label: 'Staff Dashboard', to: '/staff/dashboard', permission: 'staff:view', dashboard: true },
      { label: 'Staff Directory', to: '/staff', permission: 'staff:view', end: true },
      { label: 'Staff Attendance', to: '/staff/attendance', permission: 'staff:view' },
      { label: 'Workload & Mapping', to: '/staff/workload', permission: 'staff:view' },
      { label: 'Substitutions', to: '/staff/substitutions', permission: 'staff:view' },
      { label: 'Payroll', to: '/staff/payroll', permission: 'staff:payroll' },
      { label: 'Recruitment', to: '/staff/recruitment', permission: 'staff:create' },
      { label: 'Appraisal & Training', to: '/staff/appraisal', permission: 'staff:edit' },
    ],
  },
  {
    id: 'academics',
    label: 'Academics',
    icon: GraduationCap,
    items: [
      { label: 'Academic Dashboard', to: '/academics/dashboard', permission: 'academics:view', dashboard: true },
      { label: 'Classes, Sections & Subjects', to: '/academics/structure', permission: 'academics:view' },
      { label: 'Timetable', to: '/academics/timetable', permission: 'academics:view' },
      { label: 'Academic Calendar', to: '/academics/calendar', permission: 'academics:view' },
      { label: 'Syllabus & Lesson Plans', to: '/academics/syllabus', permission: 'academics:view' },
      { label: 'Homework & Assignments', to: '/academics/homework', permission: 'academics:view' },
      { label: 'Exams & Marks', to: '/exams', permission: 'exams:view' },
      { label: 'Online Learning', to: '/academics/online', permission: 'academics:view' },
    ],
  },
  {
    id: 'finance',
    label: 'Finance',
    icon: Wallet,
    items: [
      { label: 'Finance Dashboard', to: '/finance/dashboard', permission: 'fees:view', dashboard: true },
      { label: 'Fee Collection', to: '/finance/collect', permission: 'fees:collect' },
      { label: 'Dues & Defaulters', to: '/finance/dues', permission: 'fees:view' },
      { label: 'Concessions & Scholarships', to: '/finance/concessions', permission: 'fees:view' },
      { label: 'Receipts & Refunds', to: '/finance/receipts', permission: 'fees:view' },
      { label: 'Expenses & Accounts', to: '/finance/expenses', permission: 'fees:edit' },
      { label: 'Fee Structure', to: '/finance/structure', permission: 'fees:edit' },
      { label: 'Financial Reports', to: '/finance/reports', permission: 'fees:report' },
    ],
  },
  {
    id: 'transport',
    label: 'Transport',
    icon: Bus,
    items: [
      { label: 'Transport Dashboard', to: '/transport/dashboard', permission: 'transport:view', dashboard: true },
      { label: 'Routes & Stops', to: '/transport/routes', permission: 'transport:view' },
      { label: 'Vehicles & Drivers', to: '/transport/vehicles', permission: 'transport:view' },
      { label: 'Student Allocation', to: '/transport/allocation', permission: 'transport:allocate' },
      { label: 'Live Tracking', to: '/transport/tracking', permission: 'transport:track' },
      { label: 'Transport Fees', to: '/transport/fees', permission: 'transport:view' },
      { label: 'Maintenance & Compliance', to: '/transport/compliance', permission: 'transport:view' },
    ],
  },
  {
    id: 'library',
    label: 'Library',
    icon: Library,
    items: [
      { label: 'Library Dashboard', to: '/library/dashboard', permission: 'library:view', dashboard: true },
      { label: 'Book Catalogue', to: '/library/catalogue', permission: 'library:view' },
      { label: 'Issue & Return', to: '/library/circulation', permission: 'library:issue' },
      { label: 'Members', to: '/library/members', permission: 'library:view' },
      { label: 'Fines & Lost Books', to: '/library/fines', permission: 'library:view' },
      { label: 'Digital Library', to: '/library/digital', permission: 'library:view' },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventory & Assets',
    icon: Boxes,
    items: [
      { label: 'Inventory Dashboard', to: '/inventory/dashboard', permission: 'inventory:view', dashboard: true },
      { label: 'Stock & Stores', to: '/inventory/stock', permission: 'inventory:view' },
      { label: 'Purchase Orders & Vendors', to: '/inventory/purchase', permission: 'inventory:purchase' },
      { label: 'Issues & Returns', to: '/inventory/issues', permission: 'inventory:issue' },
      { label: 'Asset Register', to: '/inventory/assets', permission: 'inventory:assets' },
      { label: 'Uniform & Book Shop', to: '/inventory/shop', permission: 'inventory:view' },
    ],
  },
  {
    id: 'hostel',
    label: 'Hostel',
    icon: BedDouble,
    items: [
      { label: 'Hostel Dashboard', to: '/hostel/dashboard', permission: 'hostel:view', dashboard: true },
      { label: 'Rooms & Allocation', to: '/hostel/rooms', permission: 'hostel:view' },
      { label: 'Mess Management', to: '/hostel/mess', permission: 'hostel:view' },
      { label: 'Visitors & Leave Passes', to: '/hostel/passes', permission: 'hostel:view' },
      { label: 'Hostel Fees', to: '/hostel/fees', permission: 'hostel:view' },
    ],
  },
  {
    id: 'health',
    label: 'Health & Safety',
    icon: Activity,
    items: [
      { label: 'Health & Safety Dashboard', to: '/health/dashboard', permission: 'health:view', dashboard: true },
      { label: 'Health Room Visits', to: '/health/visits', permission: 'health:view' },
      { label: 'Visitor & Gate Management', to: '/health/visitors', permission: 'health:visitors' },
      { label: 'Incidents & Safety', to: '/health/incidents', permission: 'health:incidents' },
      { label: 'Emergency Contacts & Drills', to: '/health/emergency', permission: 'health:view' },
    ],
  },
  {
    id: 'communication',
    label: 'Parents & Communication',
    icon: MessageSquare,
    items: [
      { label: 'Communication Dashboard', to: '/communication/dashboard', permission: 'communication:view', dashboard: true },
      { label: 'Notices & Circulars', to: '/communication/notices', permission: 'communication:view' },
      { label: 'SMS, WhatsApp & Push', to: '/communication/messages', permission: 'communication:send_sms' },
      { label: 'PTM & Events', to: '/communication/ptm', permission: 'communication:view' },
      { label: 'Feedback & Surveys', to: '/communication/surveys', permission: 'communication:surveys' },
      { label: 'Requests & Complaints', to: '/communication/complaints', permission: 'communication:view' },
      { label: 'Parent Accounts', to: '/communication/parents', permission: 'communication:view' },
    ],
  },
  {
    id: 'compliance',
    label: 'Compliance',
    icon: FileCheck2,
    items: [
      { label: 'Compliance Dashboard', to: '/compliance/dashboard', permission: 'compliance:view', dashboard: true },
      { label: 'UDISE+ & APAAR', to: '/compliance/udise', permission: 'compliance:view' },
      { label: 'Affiliation & Licences', to: '/compliance/affiliation', permission: 'compliance:view' },
      { label: 'Safety Certificates', to: '/compliance/safety', permission: 'compliance:view' },
      { label: 'RTE & Government Returns', to: '/compliance/rte', permission: 'compliance:view' },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
    items: [
      { label: 'Management Dashboard', to: '/reports/management', permission: 'reports:view_student', dashboard: true },
      { label: 'Report Center', to: '/reports', end: true, permission: 'reports:view_student' },
      { label: 'Scheduled Reports', to: '/reports/scheduled', permission: 'reports:view_student' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    items: [
      { label: 'School Configuration', to: '/settings/school', permission: 'settings:view' },
      { label: 'Users & Access', to: '/settings/users', permission: 'settings:manage_users' },
      { label: 'Roles & Permissions', to: '/settings/roles', permission: 'settings:manage_roles' },
      { label: 'Integrations', to: '/settings/integrations', permission: 'settings:integrations' },
      { label: 'Data Import', to: '/settings/import', permission: 'settings:edit_school' },
      { label: 'Audit Logs', to: '/settings/audit', permission: 'audit:view' },
      { label: 'Backup & Privacy', to: '/settings/privacy', permission: 'settings:edit_school' },
      { label: 'Billing', to: '/settings/billing', permission: 'settings:edit_school' },
      { label: 'Year Rollover', to: '/settings/rollover', permission: 'settings:edit_school' },
      { label: 'Support', to: '/settings/support', permission: 'settings:view' },
    ],
  },
];

export interface MobileTab {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

/** Bottom-tab navigation for phone-style roles. */
export const MOBILE_NAV: Record<Extract<Role, 'teacher' | 'parent' | 'student' | 'driver'>, MobileTab[]> = {
  teacher: [
    { label: 'Home', to: '/teacher', icon: Home, end: true },
    { label: 'Attendance', to: '/teacher/attendance', icon: CheckSquare },
    { label: 'Marks', to: '/teacher/marks', icon: ClipboardList },
    { label: 'Homework', to: '/teacher/homework', icon: BookOpen },
    { label: 'More', to: '/teacher/more', icon: Settings },
  ],
  parent: [
    { label: 'Home', to: '/parent', icon: Home, end: true },
    { label: 'Attendance', to: '/parent/attendance', icon: CalendarDays },
    { label: 'Results', to: '/parent/results', icon: ClipboardList },
    { label: 'Fees', to: '/parent/fees', icon: Coins },
    { label: 'More', to: '/parent/more', icon: Settings },
  ],
  student: [
    { label: 'Home', to: '/student', icon: Home, end: true },
    { label: 'Timetable', to: '/student/timetable', icon: CalendarDays },
    { label: 'Homework', to: '/student/homework', icon: BookOpen },
    { label: 'Results', to: '/student/results', icon: ClipboardList },
    { label: 'More', to: '/student/more', icon: Settings },
  ],
  driver: [
    { label: 'Home', to: '/driver', icon: Home, end: true },
    { label: 'Check', to: '/driver/check', icon: ShieldCheck },
    { label: 'Trip', to: '/driver/trip', icon: Bus },
    { label: 'Calendar', to: '/driver/calendar', icon: CalendarDays },
    { label: 'SOS', to: '/driver/sos', icon: Activity },
  ],
};

export type IconProps = LucideProps;
