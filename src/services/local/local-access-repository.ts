import { DEFAULT_ROLE_PERMISSIONS, ROLE_DESCRIPTIONS } from '@/features/access/defaults';
import type { AccessRepository, CreateRoleInput } from '@/features/access/repository';
import {
  accessStateSchema,
  type AccessState,
  type RoleAssignment,
  type RoleDefinition,
  type ScopeRule,
} from '@/features/access/types';
import { newId } from '@/lib/id';
import { slugify } from '@/lib/format';
import { ConflictError, NotFoundError } from '@/services/errors';
import { nowISO, stamp, touch } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';
import { ROLE_META, ROLES, type Role } from '@/types/auth';
import { DEMO_USERS } from '@/mocks/demo-users';

function seedAccess(): AccessState {
  const t = nowISO();
  const roles: RoleDefinition[] = ROLES.map((id) => ({
    id,
    name: ROLE_META[id].label,
    description: ROLE_DESCRIPTIONS[id],
    permissions: DEFAULT_ROLE_PERMISSIONS[id],
    builtIn: true,
    createdAt: t,
    updatedAt: t,
  }));

  const assignments: RoleAssignment[] = DEMO_USERS.map((u) => ({
    id: `asg_${u.id}`,
    userId: u.id,
    userName: u.name,
    designation: u.designation,
    department: u.department,
    roleIds: [...u.roles],
    createdAt: t,
    updatedAt: t,
  }));

  const scopes: ScopeRule[] = [
    {
      id: 'scope_teacher_att',
      roleId: 'teacher',
      permission: 'attendance:mark',
      label: 'Assigned class only',
      targetIds: ['own'],
      createdAt: t,
      updatedAt: t,
    },
    {
      id: 'scope_teacher_marks',
      roleId: 'teacher',
      permission: 'exams:enter_marks',
      label: 'Assigned subjects only',
      targetIds: ['own'],
      createdAt: t,
      updatedAt: t,
    },
  ];

  return { roles, assignments, scopes };
}

export const accessStore = createLocalStore<AccessState>({
  name: 'access',
  version: 1,
  schema: accessStateSchema,
  seed: seedAccess,
});

export class LocalAccessRepository implements AccessRepository {
  async listRoles() {
    return accessStore.read().roles;
  }

  async getRole(id: string) {
    const role = accessStore.read().roles.find((r) => r.id === id);
    if (!role) throw new NotFoundError('Role', id);
    return role;
  }

  async createRole(input: CreateRoleInput) {
    const id = `custom_${slugify(input.name)}_${newId().slice(0, 6)}`;
    const role = stamp({ ...input, builtIn: false }, id);
    accessStore.update((s) => {
      if (s.roles.some((r) => r.name.toLowerCase() === input.name.toLowerCase())) {
        throw new ConflictError(`A role named "${input.name}" already exists`);
      }
      return { ...s, roles: [...s.roles, role] };
    });
    return role;
  }

  async updateRole(id: string, patch: Partial<CreateRoleInput>) {
    const state = accessStore.read();
    const idx = state.roles.findIndex((r) => r.id === id);
    if (idx < 0) throw new NotFoundError('Role', id);
    const updated: RoleDefinition = touch<RoleDefinition>(state.roles[idx]!, patch);
    const roles = [...state.roles];
    roles[idx] = updated;
    accessStore.write({ ...state, roles });
    return updated;
  }

  async deleteRole(id: string) {
    accessStore.update((s) => {
      const role = s.roles.find((r) => r.id === id);
      if (!role) throw new NotFoundError('Role', id);
      if (role.builtIn) throw new ConflictError('Built-in roles cannot be deleted');
      return {
        ...s,
        roles: s.roles.filter((r) => r.id !== id),
        assignments: s.assignments.map((a) => ({
          ...a,
          roleIds: a.roleIds.filter((rid) => rid !== id),
        })),
        scopes: s.scopes.filter((sc) => sc.roleId !== id),
      };
    });
  }

  async resetRole(id: string) {
    if (!(ROLES as readonly string[]).includes(id)) throw new ConflictError('Only built-in roles can be reset');
    return this.updateRole(id, { permissions: DEFAULT_ROLE_PERMISSIONS[id as Role] });
  }

  async listAssignments() {
    return accessStore.read().assignments;
  }

  async setAssignment(userId: string, roleIds: string[]) {
    const state = accessStore.read();
    const idx = state.assignments.findIndex((a) => a.userId === userId);
    if (idx < 0) throw new NotFoundError('User', userId);
    const result: RoleAssignment = touch<RoleAssignment>(state.assignments[idx]!, { roleIds });
    const assignments = [...state.assignments];
    assignments[idx] = result;
    accessStore.write({ ...state, assignments });
    return result;
  }

  async createUser(input: { userName: string; designation?: string; department?: string; roleIds: string[] }) {
    if (!input.roleIds.length) throw new ConflictError('Assign at least one role');
    const state = accessStore.read();
    if (state.assignments.some((a) => a.userName.toLowerCase() === input.userName.toLowerCase())) {
      throw new ConflictError(`A user named "${input.userName}" already exists`);
    }
    const id = newId('usr');
    const assignment: RoleAssignment = stamp({ userId: id, userName: input.userName, designation: input.designation, department: input.department, roleIds: input.roleIds }, `asg_${id}`);
    accessStore.write({ ...state, assignments: [...state.assignments, assignment] });
    return assignment;
  }

  async removeUser(userId: string) {
    const state = accessStore.read();
    const a = state.assignments.find((x) => x.userId === userId);
    if (!a) throw new NotFoundError('User', userId);
    if (a.roleIds.includes('admin') && state.assignments.filter((x) => x.roleIds.includes('admin')).length === 1) {
      throw new ConflictError('Cannot remove the only admin user');
    }
    accessStore.write({ ...state, assignments: state.assignments.filter((x) => x.userId !== userId) });
  }

  async listScopeRules() {
    return accessStore.read().scopes;
  }

  async addScopeRule(rule: Omit<ScopeRule, 'id' | 'createdAt' | 'updatedAt'>) {
    const created = stamp(rule, newId('scope'));
    accessStore.update((s) => ({ ...s, scopes: [...s.scopes, created] }));
    return created;
  }

  async removeScopeRule(id: string) {
    accessStore.update((s) => ({ ...s, scopes: s.scopes.filter((r) => r.id !== id) }));
  }
}
