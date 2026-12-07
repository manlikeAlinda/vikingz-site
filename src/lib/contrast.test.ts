import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio, readHexTokens } from './contrast';
import { pairs } from './palette';

describe('contrast', () => {
  it('matches known WCAG ratios', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
  it('keeps every palette pair in global.css at its minimum', () => {
    const t = readHexTokens(readFileSync('src/styles/global.css', 'utf8'));
    for (const p of pairs) {
      const fg = t.get(p.fg);
      const bg = t.get(p.bg);
      expect(fg, p.fg).toBeDefined();
      expect(bg, p.bg).toBeDefined();
      expect(contrastRatio(fg ?? '', bg ?? ''), `${p.fg} on ${p.bg}`).toBeGreaterThanOrEqual(p.min);
    }
  });
});
