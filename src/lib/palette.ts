// Text/background pairs that the site uses, checked against WCAG 2.2 AA in
// src/lib/contrast.test.ts and at build time on /style-guide/.
export type Pair = { fg: string; bg: string; use: string; min: number };

const light = ['--paper-100', '--paper-50', '--paper-0', '--paper-200'];
const ink = ['--ink-950', '--ink-900', '--ink-800'];

export const swatches = [
  '--ink-950',
  '--ink-900',
  '--ink-800',
  '--ink-600',
  '--ink-500',
  '--paper-0',
  '--paper-50',
  '--paper-100',
  '--paper-200',
  '--paper-300',
  '--paper-400',
  '--red-600',
  '--red-400',
];

export const pairs: Pair[] = [
  ...light.map((bg) => ({ fg: '--ink-950', bg, use: 'Body text, light layout', min: 4.5 })),
  ...light.map((bg) => ({ fg: '--ink-500', bg, use: 'Muted text, light layout', min: 4.5 })),
  ...light.slice(0, 3).map((bg) => ({ fg: '--red-600', bg, use: 'Kit red text and focus ring, light layout', min: 4.5 })),
  { fg: '--paper-0', bg: '--red-600', use: 'Text on red buttons and W badges', min: 4.5 },
  ...ink.map((bg) => ({ fg: '--paper-50', bg, use: 'Body text on dark panels', min: 4.5 })),
  ...ink.map((bg) => ({ fg: '--paper-400', bg, use: 'Muted text on dark panels', min: 4.5 })),
  ...ink.map((bg) => ({ fg: '--red-400', bg, use: 'Red text and focus ring on dark panels', min: 4.5 })),
  { fg: '--ink-950', bg: '--red-400', use: 'Text on red, dark panels', min: 4.5 },
];
