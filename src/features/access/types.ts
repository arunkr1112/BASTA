import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';
import type { Permission } from '@/types/access';
import { ROLES } from '@/types/auth';

const permissionSchema = z.custom<Permission>(
  (v) => typeof v === 'string' && /^[a-z_]+:[a-z_]+$/.test(v),
  'Invalid permission',
);

export const roleDefinitionSchema = baseEntitySchema.extend({
  /** Built-in roles use their Role id; custom roles use a generated id. */
  name: z.string().min(2).max(40),
  description: z.string().max(200),
  permissions: z.array(permissionSchema),
  builtIn: z.boolean(),
});

export type RoleDefinition = z.infer<typeof roleDefinitionSchema>;

export const roleAssignmentSchema = baseEntitySchema.extend({
  /** The demo user this assignment belongs to (matches SessionUser.id / staff id) */
  userId: z.string(),
  userName: z.string(),
  designation: z.string().optional(),
  department: z.string().optional(),
  roleIds: z.array(z.string()).min(1),
});

export type RoleAssignment = z.infer<typeof roleAssignmentSchema>;

export const scopeRuleSchema = baseEntitySchema.extend({
  roleId: z.string(),
  permission: permissionSchema,
  label: z.string(),
  targetIds: z.array(z.string()),
});

export type ScopeRule = z.infer<typeof scopeRuleSchema>;

export const accessStateSchema = z.object({
  roles: z.array(roleDefinitionSchema),
  assignments: z.array(roleAssignmentSchema),
  scopes: z.array(scopeRuleSchema),
});

export type AccessState = z.infer<typeof accessStateSchema>;

export const BUILT_IN_ROLE_IDS = ROLES;
