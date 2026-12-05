import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import type { CreateRoleInput } from '@/features/access/repository';
import type { ScopeRule } from '@/features/access/types';
import { qk } from '@/lib/query-keys';
import { useRepo } from '@/services/repository-provider';

export function useRoleDefinitions() {
  const repo = useRepo('access');
  return useQuery({ queryKey: qk.access.roles(), queryFn: () => repo.listRoles() });
}

export function useRoleAssignments() {
  const repo = useRepo('access');
  return useQuery({ queryKey: qk.access.assignments(), queryFn: () => repo.listAssignments() });
}

export function useScopeRules() {
  const repo = useRepo('access');
  return useQuery({ queryKey: qk.access.scopes(), queryFn: () => repo.listScopeRules() });
}

export function useAccessMutations() {
  const repo = useRepo('access');
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: qk.access.all });

  const updateRole = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<CreateRoleInput> }) =>
      repo.updateRole(id, patch),
    onSuccess: () => invalidate(),
    onError: (e: Error) => toast.error(e.message),
  });

  const createRole = useMutation({
    mutationFn: (input: CreateRoleInput) => repo.createRole(input),
    onSuccess: (r) => {
      invalidate();
      toast.success(`Role "${r.name}" created`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteRole = useMutation({
    mutationFn: (id: string) => repo.deleteRole(id),
    onSuccess: () => {
      invalidate();
      toast.success('Role deleted');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const resetRole = useMutation({
    mutationFn: (id: string) => repo.resetRole(id),
    onSuccess: (r) => {
      invalidate();
      toast.success(`${r.name} reset to default permissions`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const setAssignment = useMutation({
    mutationFn: ({ userId, roleIds }: { userId: string; roleIds: string[] }) =>
      repo.setAssignment(userId, roleIds),
    onSuccess: (a) => {
      invalidate();
      toast.success(`Roles updated for ${a.userName}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createUser = useMutation({
    mutationFn: (input: { userName: string; designation?: string; department?: string; roleIds: string[] }) => repo.createUser(input),
    onSuccess: (a) => {
      invalidate();
      toast.success(`${a.userName} added`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeUser = useMutation({
    mutationFn: (userId: string) => repo.removeUser(userId),
    onSuccess: () => {
      invalidate();
      toast.success('User removed');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addScope = useMutation({
    mutationFn: (rule: Omit<ScopeRule, 'id' | 'createdAt' | 'updatedAt'>) => repo.addScopeRule(rule),
    onSuccess: () => {
      invalidate();
      toast.success('Scope rule added');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeScope = useMutation({
    mutationFn: (id: string) => repo.removeScopeRule(id),
    onSuccess: () => {
      invalidate();
      toast.success('Scope rule removed');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { updateRole, createRole, deleteRole, resetRole, setAssignment, createUser, removeUser, addScope, removeScope };
}
