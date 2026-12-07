/**
 * Resource-action permission model.
 * A permission is `${resource}:${action}`. Roles hold a set of permissions.
 * A user's effective permissions are the union of all of their roles.
 * Scope rules can narrow a permission to specific records (e.g. one class).
 */

export const RESOURCES = {
  students: ['view', 'create', 'edit', 'delete', 'export'],
  admissions: ['view', 'create', 'process', 'approve', 'report'],
  attendance: ['view', 'mark', 'edit', 'report'],
  fees: ['view', 'collect', 'edit', 'refund', 'report'],
  exams: ['view', 'create', 'enter_marks', 'publish', 'report'],
  academics: ['view', 'edit', 'timetable', 'homework'],
  staff: ['view', 'create', 'edit', 'delete', 'payroll'],
  transport: ['view', 'manage_routes', 'track', 'allocate', 'report'],
  library: ['view', 'issue', 'return', 'catalogue', 'report'],
  inventory: ['view', 'issue', 'purchase', 'assets', 'report'],
  hostel: ['view', 'allot', 'mess', 'passes', 'report'],
  health: ['view', 'log', 'incidents', 'visitors'],
  communication: ['view', 'send_sms', 'send_notice', 'ptm', 'surveys'],
  compliance: ['view', 'submit', 'upload', 'report'],
  reports: ['view_student', 'view_fee', 'view_attendance', 'view_exam', 'view_staff'],
  approvals: ['view', 'approve', 'reject'],
  settings: ['view', 'edit_school', 'manage_users', 'manage_roles', 'integrations'],
  audit: ['view', 'export'],
  sessions: ['view', 'switch'],
} as const;

export type Resource = keyof typeof RESOURCES;
export type ActionOf<R extends Resource> = (typeof RESOURCES)[R][number];

export type Permission = {
  [R in Resource]: `${R}:${ActionOf<R>}`;
}[Resource];

export const RESOURCE_LABELS: Record<Resource, string> = {
  students: 'Students',
  admissions: 'Admissions',
  attendance: 'Attendance',
  fees: 'Fees',
  exams: 'Exams & Marks',
  academics: 'Academics',
  staff: 'Staff & HR',
  transport: 'Transport',
  library: 'Library',
  inventory: 'Inventory',
  hostel: 'Hostel',
  health: 'Health & Safety',
  communication: 'Communication',
  compliance: 'Compliance',
  reports: 'Reports',
  approvals: 'Approvals',
  settings: 'Settings',
  audit: 'Audit Logs',
  sessions: 'Academic Sessions',
};

export function actionLabel(action: string): string {
  return action.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

export function permission<R extends Resource>(resource: R, action: ActionOf<R>): Permission {
  return `${resource}:${action}` as Permission;
}

export function allPermissions(): Permission[] {
  return (Object.keys(RESOURCES) as Resource[]).flatMap((r) =>
    (RESOURCES[r] as readonly string[]).map((a) => `${r}:${a}` as Permission),
  );
}

/** Narrow a permission to specific records, e.g. attendance:mark for class 7-A only. */
export interface ScopeRule {
  id: string;
  roleId: string;
  permission: Permission;
  /** Human-readable scope target, e.g. "Class 7-A" */
  label: string;
  /** Record identifiers the permission is limited to (e.g. section ids) */
  targetIds: string[];
  createdAt: string;
}
