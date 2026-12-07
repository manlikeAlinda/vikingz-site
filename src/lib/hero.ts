// Cut-out players for the Home hero slider. Each file in
// src/assets/photos/hero/ needs an entry here: alt text, and whether the
// player has given consent. The build fails if a file has no entry.
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/hero/*.png', { eager: true });

/** [CONFIRM WITH CLUB]: player names and consent for every shot. */
const meta: Record<string, string> = {
  '01-trophy': "[Player name] holds the TSL Memorial Cup 2026 trophy, wearing his winner's medal.",
  '02-heart': '[Player name] makes a heart with his hands at the Memorial Cup final.',
  '03-celebrate': '[Player name] celebrates with a finger raised against Knights.',
  '04-control': '[Player name] brings the ball down on his chest against Zuluz.',
  '05-juggle': '[Player name] keeps the ball up on his thigh against Zuluz.',
  '06-dribble': '[Player name] drives forward with the ball against Vulcanz.',
  '07-stride': '[Player name], number 16, strides onto the ball against Devils.',
  '08-ready': '[Player name], number 9, watches the play against Devils.',
  '09-point': '[Player name] directs his teammates against Kiama.',
  '10-strike': '[Player name] strikes the ball against Vulcanz.',
};

export interface HeroSlide {
  src: ImageMetadata;
  alt: string;
}

export const heroSlides: HeroSlide[] = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, mod]) => {
    const key = path.split('/').pop()?.replace(/\.png$/, '') ?? path;
    const alt = meta[key];
    if (!alt) throw new Error(`src/lib/hero.ts: no alt text for src/assets/photos/hero/${key}.png`);
    return { src: mod.default, alt };
  });

if (heroSlides.length === 0) throw new Error('src/lib/hero.ts: src/assets/photos/hero/ has no cut-outs');
