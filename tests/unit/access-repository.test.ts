import { describe, expect, it } from 'vitest';

import { DEFAULT_ROLE_PERMISSIONS } from '@/features/access/defaults';
import { LocalAccessRepository } from '@/services/local/local-access-repository';

describe('LocalAccessRepository', () => {
  it('seeds built-in roles with default permissions', async () => {
    const repo = new LocalAccessRepository();
    const roles = await repo.listRoles();
    expect(roles.map((r) => r.id)).toContain('teacher');
    const teacher = roles.find((r) => r.id === 'teacher')!;
    expect(teacher.builtIn).toBe(true);
    expect(teacher.permissions).toEqual(DEFAULT_ROLE_PERMISSIONS.teacher);
  });

  it('edits a role, then resets it to defaults', async () => {
    const repo = new LocalAccessRepository();
    const updated = await repo.updateRole('teacher', { permissions: [...DEFAULT_ROLE_PERMISSIONS.teacher, 'fees:view'] });
    expect(updated.permissions).toContain('fees:view');
    const reset = await repo.resetRole('teacher');
    expect(reset.permissions).not.toContain('fees:view');
  });

  it('creates, assigns and deletes a custom role', async () => {
    const repo = new LocalAccessRepository();
    const role = await repo.createRole({ name: 'Exam Cell', description: 'Runs exams', permissions: ['exams:view', 'exams:publish'] });
    expect(role.builtIn).toBe(false);
    await expect(repo.createRole({ name: 'exam cell', description: '', permissions: [] })).rejects.toThrow(/already exists/i);

    const asg = await repo.setAssignment('usr_teacher', ['teacher', role.id]);
    expect(asg.roleIds).toEqual(['teacher', role.id]);

    await repo.deleteRole(role.id);
    const after = (await repo.listAssignments()).find((a) => a.userId === 'usr_teacher')!;
    expect(after.roleIds).toEqual(['teacher']);
    await expect(repo.deleteRole('admin')).rejects.toThrow(/built-in/i);
  });
});
