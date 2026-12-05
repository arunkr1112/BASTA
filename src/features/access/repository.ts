import type { RoleAssignment, RoleDefinition, ScopeRule } from '@/features/access/types';
import type { Permission } from '@/types/access';

export interface CreateRoleInput {
  name: string;
  description: string;
  permissions: Permission[];
}

export interface AccessRepository {
  listRoles(): Promise<RoleDefinition[]>;
  getRole(id: string): Promise<RoleDefinition>;
  createRole(input: CreateRoleInput): Promise<RoleDefinition>;
  updateRole(id: string, patch: Partial<CreateRoleInput>): Promise<RoleDefinition>;
  deleteRole(id: string): Promise<void>;
  /** Restore a built-in role to its default permissions. */
  resetRole(id: string): Promise<RoleDefinition>;

  listAssignments(): Promise<RoleAssignment[]>;
  setAssignment(userId: string, roleIds: string[]): Promise<RoleAssignment>;
  /** Adds a new login user (demo: no password, no invite email) with the given roles. */
  createUser(input: { userName: string; designation?: string; department?: string; roleIds: string[] }): Promise<RoleAssignment>;
  removeUser(userId: string): Promise<void>;

  listScopeRules(): Promise<ScopeRule[]>;
  addScopeRule(rule: Omit<ScopeRule, 'id' | 'createdAt' | 'updatedAt'>): Promise<ScopeRule>;
  removeScopeRule(id: string): Promise<void>;
}
