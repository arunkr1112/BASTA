import { describe, expect, it } from 'vitest';

import { LocalCommunicationRepository } from '@/services/local/local-communication-repository';
import { LocalHostelRepository } from '@/services/local/local-hostel-repository';
import { LocalStudentsRepository } from '@/services/local/local-students-repository';

describe('LocalHostelRepository', () => {
  it('allots rooms within capacity and wait-lists beyond it', async () => {
    const repo = new LocalHostelRepository();
    const rooms = await repo.listRooms('hb_a');
    const allocations = await repo.listAllocations({ blockId: 'hb_a' });
    const free = rooms.find((r) => allocations.filter((a) => a.roomId === r.id).length < r.beds)!;
    const students = await new LocalStudentsRepository().list({ classId: 'cls_11' });
    const boarderIds = new Set((await repo.listAllocations()).map((a) => a.studentId));
    const candidates = students.filter((s) => !boarderIds.has(s.id) && s.gender === 'Male');
    const a = await repo.allot({ studentId: candidates[0]!.id, roomId: free.id, plan: 'Full board' });
    expect(a.status).toBe('Active');
    expect(a.monthlyFee).toBe(5000);
    await expect(repo.allot({ studentId: candidates[0]!.id, roomId: free.id, plan: 'Room only' })).rejects.toThrow(/already/i);
    const stats = await repo.stats();
    expect(stats.occupied).toBeGreaterThan(0);
    expect(stats.byBlock).toHaveLength(3);
  });
});

describe('LocalCommunicationRepository', () => {
  it('resolves audience sizes and sends a message spending credits', async () => {
    const repo = new LocalCommunicationRepository();
    const parents = await repo.audienceSize('Parents');
    expect(parents).toBeGreaterThan(100);
    const before = await repo.credits();
    const log = await repo.sendMessage({ body: 'Hello parents', audience: 'section:sec_4a', channel: 'SMS' });
    expect(log.recipients).toBe(8);
    expect(log.delivered).toBeLessThanOrEqual(8);
    expect((await repo.credits()).sms).toBe(before.sms - 8);
    await expect(repo.sendMessage({ body: '', audience: 'Parents', channel: 'App' })).rejects.toThrow(/body/i);
  });

  it('publishes a notice to the resolved audience', async () => {
    const repo = new LocalCommunicationRepository();
    const n = await repo.createNotice({ title: 'Test', body: 'Body', audience: 'Staff', channels: ['App'], publishOn: '2026-12-05', category: 'General' });
    expect(n.status).toBe('Draft');
    const p = await repo.publishNotice(n.id);
    expect(p.status).toBe('Published');
    expect(p.sentTo).toBe(26);
    await expect(repo.publishNotice(n.id)).rejects.toThrow(/already/i);
  });

  it('books a PTM slot once', async () => {
    const repo = new LocalCommunicationRepository();
    const [ptm] = await repo.listPtm();
    const open = ptm!.bookings.find((b) => b.status === 'Open')!;
    const u = await repo.bookSlot(ptm!.id, open.time, open.teacherId, 'stu_001', 'Rohit Sharma');
    expect(u.bookings.find((b) => b.time === open.time && b.teacherId === open.teacherId)?.status).toBe('Booked');
    await expect(repo.bookSlot(ptm!.id, open.time, open.teacherId, 'stu_002', 'X')).rejects.toThrow(/already booked/i);
  });
});
