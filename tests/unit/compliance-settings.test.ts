import { describe, expect, it } from 'vitest';

import { LocalComplianceRepository } from '@/services/local/local-compliance-repository';
import { LocalSettingsRepository } from '@/services/local/local-settings-repository';

describe('LocalComplianceRepository', () => {
  it('computes UDISE+ completeness from student records', async () => {
    const repo = new LocalComplianceRepository();
    const u = await repo.udiseCompleteness();
    expect(u.total).toBe(168);
    expect(u.percent).toBeGreaterThan(50);
    expect(u.missing.find((m) => m.field === 'APAAR ID')!.count).toBe(u.total - u.apaarAssigned);
  });

  it('flags overdue returns and expiring certificates', async () => {
    const repo = new LocalComplianceRepository();
    const returns = await repo.listReturns();
    expect(returns.some((r) => r.status === 'Overdue')).toBe(true);
    const stats = await repo.stats();
    expect(stats.certificatesExpiring30).toBeGreaterThan(0);
    expect(stats.certificatesExpired).toBeGreaterThan(0);
    const r = returns.find((x) => x.status === 'Overdue')!;
    const done = await repo.markSubmitted(r.id, 'REF-1');
    expect(done.status).toBe('Submitted');
  });
});

describe('LocalSettingsRepository', () => {
  it('validates and commits an import, then rolls it back', async () => {
    const repo = new LocalSettingsRepository();
    const job = await repo.validateImport({ entity: 'Students', fileName: 'new.csv', rows: 40 });
    expect(job.status).toBe('Validated');
    expect(job.valid + job.invalid).toBe(40);
    const committed = await repo.commitImport(job.id);
    expect(committed.status).toBe('Committed');
    await expect(repo.commitImport(job.id)).rejects.toThrow(/validated/i);
    expect((await repo.rollbackImport(job.id)).status).toBe('Rolled back');
  });

  it('connects an integration with masked config and previews rollover', async () => {
    const repo = new LocalSettingsRepository();
    const i = await repo.connectIntegration('rfid', { 'API key': 'sk_test_1234567890' });
    expect(i.status).toBe('Connected');
    expect(i.config['API key']).not.toContain('sk_test_123');
    expect(i.config['API key']!.endsWith('7890')).toBe(true);
    const p = await repo.rolloverPreview();
    expect(p.fromYear).toBe('2026-27');
    expect(p.toYear).toBe('2027-28');
    expect(p.classes.length).toBe(13);
    expect(p.graduating).toBeGreaterThan(0);
  });

  it('refuses to remove the only admin', async () => {
    const { LocalAccessRepository } = await import('@/services/local/local-access-repository');
    const access = new LocalAccessRepository();
    await expect(access.removeUser('usr_admin')).rejects.toThrow(/only admin/i);
    const u = await access.createUser({ userName: 'New Person', roleIds: ['teacher'] });
    expect(u.roleIds).toEqual(['teacher']);
    await access.removeUser(u.userId);
    expect((await access.listAssignments()).some((a) => a.userId === u.userId)).toBe(false);
  });
});
