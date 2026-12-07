import { describe, expect, it } from 'vitest';
import { formatDate, formatKickoff, formatUGX } from './format';

describe('format', () => {
  it('formats kick-off in Kampala time whatever the input offset', () => {
    expect(formatKickoff(new Date('2026-03-15T15:00:00+03:00'))).toBe('15 Mar 2026, 15:00');
    expect(formatKickoff(new Date('2026-03-15T12:00:00Z'))).toBe('15 Mar 2026, 15:00');
    // 22:30 UTC is already the next day in Kampala.
    expect(formatKickoff(new Date('2026-03-15T22:30:00Z'))).toBe('16 Mar 2026, 01:30');
  });
  it('formats dates', () => {
    expect(formatDate(new Date('2026-11-05T00:00:00+03:00'))).toBe('5 Nov 2026');
  });
  it('formats UGX with no decimals', () => {
    // Intl separates the code and amount with a no-break space.
    expect(formatUGX(50000)).toBe('UGX 50,000');
  });
});
