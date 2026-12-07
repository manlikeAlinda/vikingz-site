// Build-time Open Graph score cards: 1200x630 PNG, kept under 300 KB so
// WhatsApp shows the preview. Satori lays out text as SVG paths using the
// vendored fonts; sharp rasterises the SVG to PNG.
import { readFileSync } from 'node:fs';
import satori from 'satori';
import sharp from 'sharp';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
const MAX_BYTES = 300 * 1024;

// Read relative to the project root: Astro runs the build from there.
const anton = readFileSync('src/assets/og-fonts/anton-latin-400-normal.woff');
const inter = readFileSync('src/assets/og-fonts/inter-latin-700-normal.woff');
// Club crest (bone on transparent), 298x446; regenerate with scripts/make-crest.mjs.
const crest = `data:image/png;base64,${readFileSync('src/assets/brand/crest.png').toString('base64')}`;
const CREST_H = 56;
const CREST_W = Math.round((CREST_H * 298) / 446);

// Same values as the colour tokens in src/styles/global.css.
const C = { iron: '#141416', raised: '#1d1d21', bone: '#f7f6f3', muted: '#a9a69f', ember: '#ff624d' };

type Node = {
  type: string;
  props: { style?: Record<string, string | number>; children?: Node | Node[] | string; src?: string; width?: number; height?: number };
};
const el = (type: string, style: Record<string, string | number>, children?: Node | Node[] | string): Node => ({
  type,
  props: children === undefined ? { style } : { style, children },
});

export interface OgCard {
  eyebrow: string;
  home: string;
  away: string;
  /** "2–1" for results, "v" for fixtures. */
  centre: string;
  footer: string;
  usIsHome: boolean;
}

export async function renderOgCard(card: OgCard, label: string): Promise<Uint8Array<ArrayBuffer>> {
  const team = (name: string, us: boolean, align: 'flex-start' | 'flex-end') =>
    el(
      'div',
      { display: 'flex', flex: 1, justifyContent: align, fontFamily: 'Anton', fontSize: 72, lineHeight: 1, color: us ? C.ember : C.bone, textTransform: 'uppercase' },
      name,
    );

  // Satori puts padding outside a 100% box, so the padding sits on an inner flex child.
  const inner = el(
    'div',
    { display: 'flex', flexGrow: 1, flexDirection: 'column', justifyContent: 'space-between', padding: '48px 64px 56px' },
    [
      el('div', { display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 28, letterSpacing: 3, textTransform: 'uppercase' }, [
        el('div', { display: 'flex', color: C.ember }, card.eyebrow),
        el('div', { display: 'flex', alignItems: 'center', gap: 16, color: C.muted }, [
          { type: 'img', props: { src: crest, width: CREST_W, height: CREST_H, style: { width: CREST_W, height: CREST_H } } },
          el('div', { display: 'flex' }, 'Vikings Sport Club'),
        ]),
      ]),
      el('div', { display: 'flex', alignItems: 'center', gap: 40 }, [
        team(card.home, card.usIsHome, 'flex-start'),
        el(
          'div',
          { display: 'flex', fontFamily: 'Anton', fontSize: 190, lineHeight: 1, padding: '8px 28px', background: C.raised, color: C.bone },
          card.centre,
        ),
        team(card.away, !card.usIsHome, 'flex-end'),
      ]),
      el('div', { display: 'flex', fontSize: 30, color: C.muted }, card.footer),
    ],
  );
  const tree = el(
    'div',
    { width: '100%', height: '100%', display: 'flex', background: C.iron, borderTop: `16px solid ${C.ember}`, fontFamily: 'Inter', color: C.bone },
    inner,
  );

  const svg = await satori(tree, {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: [
      { name: 'Anton', data: anton, weight: 400, style: 'normal' },
      { name: 'Inter', data: inter, weight: 700, style: 'normal' },
    ],
  });
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toBuffer();
  if (png.byteLength > MAX_BYTES) {
    throw new Error(`OG image for ${label} is ${Math.round(png.byteLength / 1024)} KB; the limit is 300 KB`);
  }
  return new Uint8Array(png);
}
