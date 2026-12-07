// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL is set per environment in CI (staging and production differ).
// [DOMAIN]: the fallback is a placeholder until the club's domain is confirmed.
// An unset GitHub variable arrives as an empty string, so fall back on any falsy value.
const site = process.env.SITE_URL || 'https://example.com';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site,
  output: 'static',
  // Astro's default directory output gives clean URLs on LiteSpeed with no rewrites.
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => !page.includes('/style-guide/') })],
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Anton',
      cssVariable: '--font-anton',
      fallbacks: ['Impact', 'sans-serif'],
      display: 'swap',
      options: {
        variants: [{ src: ['./src/assets/fonts/anton-latin-400-normal.woff2'], weight: '400', style: 'normal' }],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Inter',
      cssVariable: '--font-inter',
      weights: ['100 900'],
      fallbacks: ['sans-serif'],
      display: 'swap',
      options: {
        variants: [{ src: ['./src/assets/fonts/inter-latin-wght-normal.woff2'], weight: '100 900', style: 'normal' }],
      },
    },
  ],
});
