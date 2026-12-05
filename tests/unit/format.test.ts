import { describe, expect, it } from 'vitest';

import { formatDate, formatINR, initials, maskPhone, slugify } from '@/lib/format';

describe('format helpers', () => {
  it('formats INR with Indian grouping', () => {
    expect(formatINR(123456)).toBe('₹1,23,456');
    expect(formatINR(0)).toBe('₹0');
  });
  it('formats dates and handles empties', () => {
    expect(formatDate('2026-12-05')).toBe('05 Dec 2026');
    expect(formatDate(undefined)).toBe('—');
    expect(formatDate('garbage')).toBe('—');
  });
  it('builds initials and masks phones', () => {
    expect(initials('Dr. Anita Sharma')).toBe('DA');
    expect(initials('Admin')).toBe('A');
    expect(maskPhone('9876543210')).toBe('98XXXXXX10');
  });
  it('slugifies labels', () => {
    expect(slugify('Fees & Dues')).toBe('fees-dues');
  });
});
