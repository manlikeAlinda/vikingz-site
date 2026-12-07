import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio, readHexTokens } from './contrast';

describe('contrast', () => {
  it('matches known WCAG ratios', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
  it('keeps body text pairs in global.css at 4.5:1 or more', () => {
    const t = readHexTokens(readFileSync('src/styles/global.css', 'utf8'));
    const get = (k: string) => t.get(k) ?? '';
    for (const [fg, bg] of [
      ['--bone-50', '--iron-950'],
      ['--bone-400', '--iron-800'],
      ['--ember-500', '--iron-800'],
      ['--iron-950', '--ember-500'],
      ['--ember-700', '--bone-50'],
    ] as const) {
      expect(contrastRatio(get(fg), get(bg)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
