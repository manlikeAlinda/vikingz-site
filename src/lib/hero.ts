// Cut-out players for the Home hero slider. Each file in
// src/assets/photos/hero/ needs an entry here: alt text and the match it
// came from. The build fails if a file has no entry. Every slide is a
// different player; check faces and shirt numbers before adding one.
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/hero/*.png', { eager: true });

interface Meta {
  alt: string;
  /** Short label for the callout beside the player. */
  match: string;
}

/** [CONFIRM WITH CLUB]: player names and consent for every shot. */
const meta: Record<string, Meta> = {
  '01-trophy': { alt: "[Player name] holds the TSL Memorial Cup 2026 trophy, wearing his winner's medal.", match: 'Memorial Cup final' },
  '02-heart': { alt: '[Player name] makes a heart with his hands at the Memorial Cup final.', match: 'Memorial Cup final' },
  '03-celebrate': { alt: '[Player name], number 8, celebrates with a finger raised against Knights.', match: 'v Knights' },
  '04-control': { alt: '[Player name], number 9, brings the ball down on his chest against Zuluz.', match: 'v Zuluz' },
  '05-kick': { alt: '[Player name], number 44, swings his leg through a shot against Azzarians.', match: 'v Azzarians' },
  '06-smile': { alt: '[Player name], number 45, smiles as he walks back against Kiama.', match: 'v Kiama' },
  '07-stride': { alt: '[Player name], number 18, strides onto the ball against Devils.', match: 'v Devils' },
  '08-run': { alt: '[Player name], number 3, runs back into position against Vulcanz.', match: 'v Vulcanz' },
  '09-point': { alt: '[Player name], number 23, directs his teammates against Kiama.', match: 'v Kiama' },
  '10-press': { alt: '[Player name] steps in to press against Devils.', match: 'v Devils' },
};

export interface HeroSlide extends Meta {
  src: ImageMetadata;
}

export const heroSlides: HeroSlide[] = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, mod]) => {
    const key = path.split('/').pop()?.replace(/\.png$/, '') ?? path;
    const m = meta[key];
    if (!m) throw new Error(`src/lib/hero.ts: no entry for src/assets/photos/hero/${key}.png`);
    return { src: mod.default, ...m };
  });

if (heroSlides.length === 0) throw new Error('src/lib/hero.ts: src/assets/photos/hero/ has no cut-outs');
