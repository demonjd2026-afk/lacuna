import { describe, expect, it } from 'vitest';
import { daysLate, deadline, isoDay, isWorkingDay, letter, parseDay } from '../src/scripts/exit';
import { cleanEmail } from '../src/server/http';

describe('closure clock', () => {
  it('starts counting the day after the request', () => expect(isoDay(deadline(parseDay('2026-12-30')))).toBe('2027-01-07'));
  it('knows bank Saturdays', () => {
    expect(isWorkingDay(parseDay('2027-01-02'))).toBe(true);
    expect(isWorkingDay(parseDay('2027-01-09'))).toBe(false);
    expect(isWorkingDay(parseDay('2027-01-23'))).toBe(false);
    expect(isWorkingDay(parseDay('2027-01-30'))).toBe(true);
  });
  it('counts calendar days once late', () => { expect(daysLate(parseDay('2027-01-07'), parseDay('2027-01-07'))).toBe(0); expect(daysLate(parseDay('2027-01-07'), parseDay('2027-01-11'))).toBe(4); });
});
describe('letter', () => {
  const base = { issuer: 'Axis Bank', kind: 'bank' as const, name: 'A', last4: '1234', change: 'Fee doubled.', date: '2026-12-30' };
  it('quotes the free exit only when a charge changed', () => {
    expect(letter({ ...base, reason: 'charges' })).toContain('Paragraph 23(7)');
    expect(letter({ ...base, reason: 'charges' })).toContain('Fee doubled. This');
    expect(letter({ ...base, reason: 'plain' })).not.toContain('23(7)');
  });
  it('names the right directions for a non-bank issuer', () => expect(letter({ ...base, kind: 'nbfc', reason: 'plain' })).toContain('Non-Banking Financial Companies'));
});
it('accepts real emails only', () => { expect(cleanEmail(' A@b.co ')).toBe('a@b.co'); expect(cleanEmail('a@b')).toBeNull(); expect(cleanEmail('<x>@b.com')).toBeNull(); expect(cleanEmail(5)).toBeNull(); });
