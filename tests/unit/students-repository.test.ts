import { describe, expect, it } from 'vitest';

import { LocalStudentsRepository } from '@/services/local/local-students-repository';

const base = {
  gender: 'Female' as const,
  dob: '2019-05-10',
  classId: 'cls_4',
  sectionId: 'sec_4a',
  category: 'General' as const,
  admissionDate: '2026-12-05',
  address: '12, Aliganj, Lucknow',
  status: 'Active' as const,
  rteAdmission: false,
  medical: { allergies: [], conditions: [], vaccinationsUpToDate: true },
};

describe('LocalStudentsRepository', () => {
  it('lists seeded students and filters by section and search', async () => {
    const repo = new LocalStudentsRepository();
    const all = await repo.list();
    expect(all.length).toBeGreaterThan(100);
    const sec = await repo.list({ sectionId: 'sec_4a' });
    expect(sec.every((s) => s.sectionId === 'sec_4a')).toBe(true);
    const aarav = await repo.list({ search: 'aarav sharma' });
    expect(aarav.some((s) => s.id === 'stu_001')).toBe(true);
    const byParentPhone = await repo.list({ search: '9876543210' });
    expect(byParentPhone.some((s) => s.id === 'stu_001')).toBe(true);
  });

  it('creates a student with the next admission number, roll number and linked guardians', async () => {
    const repo = new LocalStudentsRepository();
    const before = await repo.list({ sectionId: 'sec_4a' });
    const created = await repo.create({
      ...base,
      name: 'Test Child',
      guardians: [{ name: 'Test Parent', relation: 'Mother', mobile: '9999988888', isPrimary: true, appInstalled: false, consentGiven: true }],
    });
    expect(created.admissionNo).toMatch(/^SPS-2026-\d{4}$/);
    expect(created.rollNo).toBe(Math.max(...before.map((s) => s.rollNo)) + 1);
    expect(created.guardianIds).toHaveLength(1);
    const guardians = await repo.listGuardians({ studentId: created.id });
    expect(guardians[0]?.name).toBe('Test Parent');
    expect(guardians[0]?.studentIds).toContain(created.id);
  });

  it('updates, changes section and marks left without deleting', async () => {
    const repo = new LocalStudentsRepository();
    const s = await repo.create({ ...base, name: 'Move Me', guardians: [] });
    const updated = await repo.update(s.id, { address: 'New address' });
    expect(updated.address).toBe('New address');
    expect(updated.updatedAt >= s.updatedAt).toBe(true);

    const moved = await repo.changeSection(s.id, 'sec_4b');
    expect(moved.sectionId).toBe('sec_4b');
    expect(moved.classId).toBe('cls_4');

    await repo.markLeft(s.id, 'Relocated');
    const active = await repo.list();
    expect(active.some((x) => x.id === s.id)).toBe(false);
    const left = await repo.list({ status: 'Left' });
    expect(left.some((x) => x.id === s.id)).toBe(true);
  });

  it('throws NotFoundError for an unknown id', async () => {
    const repo = new LocalStudentsRepository();
    await expect(repo.get('nope')).rejects.toThrow(/not found/i);
  });

  it('routes certificate requests through approval when required', async () => {
    const repo = new LocalStudentsRepository();
    const tc = await repo.requestDocument({ studentId: 'stu_001', type: 'Transfer certificate', requestedBy: 'Parent' });
    expect(tc.status).toBe('Pending approval');
    const bonafide = await repo.requestDocument({ studentId: 'stu_001', type: 'Bonafide certificate', requestedBy: 'Parent' });
    expect(bonafide.status).toBe('Processing');
  });
});
