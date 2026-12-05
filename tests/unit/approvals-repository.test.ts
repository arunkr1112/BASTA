import { describe, expect, it } from 'vitest';

import { LocalApprovalsRepository } from '@/services/local/local-approvals-repository';
import { LocalStaffRepository } from '@/services/local/local-staff-repository';

describe('LocalApprovalsRepository', () => {
  it('lists pending first and counts them', async () => {
    const repo = new LocalApprovalsRepository();
    const all = await repo.list();
    const pending = await repo.pendingCount();
    expect(pending).toBeGreaterThan(5);
    expect(all[0]?.status).toBe('Pending');
  });

  it('approving a staff leave cascades to the leave record', async () => {
    const repo = new LocalApprovalsRepository();
    const staff = new LocalStaffRepository();
    const before = (await staff.listLeaves({ staffId: 'stf_003' })).find((l) => l.id === 'slv_3');
    expect(before?.status).toBe('Pending');
    const decided = await repo.decide('apr_2', 'Approved', 'ok');
    expect(decided.status).toBe('Approved');
    expect(decided.decidedBy).toBeTruthy();
    const after = (await staff.listLeaves({ staffId: 'stf_003' })).find((l) => l.id === 'slv_3');
    expect(after?.status).toBe('Approved');
  });

  it('refuses to decide twice', async () => {
    const repo = new LocalApprovalsRepository();
    await repo.decide('apr_1', 'Rejected');
    await expect(repo.decide('apr_1', 'Approved')).rejects.toThrow(/already/i);
  });
});
