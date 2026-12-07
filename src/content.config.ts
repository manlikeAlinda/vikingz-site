// Build-time content collections.
// https://docs.astro.build/en/guides/content-collections/
// Any invalid entry fails `astro build` with the file and field named.
import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { POINTS } from './lib/rules';

const placeholder = z.boolean().default(false);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lower-case letters, digits and hyphens only');

/** ISO 8601 with an explicit offset, always quoted in front matter. */
const isoWithOffset = z
  .string({ error: 'Must be a quoted date-time with offset, e.g. "2026-03-15T15:00:00+03:00"' })
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:[+-]\d{2}:\d{2}|Z)$/, 'Must look like "2026-03-15T15:00:00+03:00"')
  .transform((s) => new Date(s));

/** A calendar date, quoted, e.g. "2026-03-15". */
const isoDate = z
  .string({ error: 'Must be a quoted date, e.g. "2026-03-15"' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Must look like "2026-03-15"')
  .transform((s) => new Date(`${s}T00:00:00+03:00`));

const competitions = defineCollection({
  loader: file('src/content/competitions.json'),
  schema: z.object({
    id: slug,
    name: z.string().min(1),
    kind: z.enum(['league', 'cup', 'friendly']),
    placeholder,
  }),
});

const seasons = defineCollection({
  loader: file('src/content/seasons.json'),
  schema: z
    .object({
      id: slug,
      label: z.string().min(1),
      start: isoDate,
      end: isoDate,
      placeholder,
    })
    .refine((s) => s.start < s.end, { message: 'start must be before end', path: ['end'] }),
});

const players = defineCollection({
  loader: glob({ base: './src/content/players', pattern: '*.md' }),
  schema: ({ image }) =>
    z
      .object({
        name: z.string().min(1).max(60),
        nickname: z.string().max(30).optional(),
        number: z.number().int().min(1).max(99),
        position: z.enum(['GK', 'DEF', 'MID', 'FWD']),
        photo: image().optional(),
        photoAlt: z.string().min(1).optional(),
        photoConsent: z.boolean({ error: 'photoConsent is required: true or false' }),
        active: z.boolean(),
        joinedSeason: reference('seasons'),
        placeholder,
      })
      .strict() // Rejects stray fields such as a date of birth or phone number.
      .superRefine((p, ctx) => {
        if (p.photo && !p.photoAlt) {
          ctx.addIssue({ code: 'custom', path: ['photoAlt'], message: 'photoAlt is required when photo is set' });
        }
      }),
});

const matches = defineCollection({
  loader: glob({ base: './src/content/matches', pattern: '*.md' }),
  schema: ({ image }) =>
    z
      .object({
        kickoff: isoWithOffset,
        opponent: z.string().min(1).max(40),
        venue: z.string().min(1),
        side: z.enum(['home', 'away']),
        competition: reference('competitions'),
        season: reference('seasons'),
        status: z.enum(['scheduled', 'played', 'postponed', 'abandoned', 'forfeit']),
        score: z.object({ for: z.number().int().min(0), against: z.number().int().min(0) }).strict().optional(),
        lineup: z
          .object({
            starters: z.array(reference('players')).default([]),
            subs: z.array(reference('players')).default([]),
          })
          .strict()
          .default({ starters: [], subs: [] }),
        goals: z
          .array(
            z
              .object({
                scorer: z.union([z.literal('own-goal'), reference('players')]),
                minute: z.number().int().min(1).max(130).optional(),
                penalty: z.boolean().optional(),
                assist: reference('players').optional(),
              })
              .strict(),
          )
          .default([]),
        motm: reference('players').optional(),
        photos: z.array(z.object({ src: image(), alt: z.string().min(1, 'Every photo needs alt text') }).strict()).optional(),
        placeholder,
      })
      .strict()
      .superRefine((m, ctx) => {
        const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });

        if (m.status === 'played' && !m.score) issue(['score'], 'score is required when status is "played"');
        if (m.status !== 'played' && m.score) issue(['score'], `score must be removed when status is "${m.status}"`);
        if (m.status !== 'played' && m.goals.length > 0) issue(['goals'], 'goals are only allowed when status is "played"');
        if (m.score && m.goals.length !== m.score.for) {
          issue(['goals'], `${m.goals.length} goal(s) listed but score.for is ${m.score.for}`);
        }

        const inLineup = new Set([...m.lineup.starters, ...m.lineup.subs].map((r) => r.id));
        const seen = new Set<string>();
        [...m.lineup.starters, ...m.lineup.subs].forEach((r, i) => {
          if (seen.has(r.id)) issue(['lineup', i < m.lineup.starters.length ? 'starters' : 'subs'], `${r.id} is listed twice`);
          seen.add(r.id);
        });
        m.goals.forEach((g, i) => {
          if (g.scorer !== 'own-goal' && !inLineup.has(g.scorer.id)) {
            issue(['goals', i, 'scorer'], `${g.scorer.id} scored but is not in the line-up`);
          }
          if (g.assist && !inLineup.has(g.assist.id)) {
            issue(['goals', i, 'assist'], `${g.assist.id} assisted but is not in the line-up`);
          }
          if (g.assist && g.scorer !== 'own-goal' && g.assist.id === g.scorer.id) {
            issue(['goals', i, 'assist'], 'a player cannot assist their own goal');
          }
        });
        if (m.motm && !inLineup.has(m.motm.id)) issue(['motm'], `${m.motm.id} is man of the match but is not in the line-up`);
      }),
});

const tableRow = z
  .object({
    team: z.string().min(1),
    played: z.number().int().min(0),
    won: z.number().int().min(0),
    drawn: z.number().int().min(0),
    lost: z.number().int().min(0),
    gf: z.number().int().min(0),
    ga: z.number().int().min(0),
    points: z.number().int(),
  })
  .strict();

const tables = defineCollection({
  // One file per season: tables/<season-id>.json
  loader: glob({ base: './src/content/tables', pattern: '*.json' }),
  schema: z
    .object({
      updatedOn: isoDate,
      rows: z.array(tableRow).min(2),
      placeholder,
    })
    .strict()
    .superRefine((t, ctx) => {
      t.rows.forEach((r, i) => {
        if (r.played !== r.won + r.drawn + r.lost) {
          ctx.addIssue({
            code: 'custom',
            path: ['rows', i, 'played'],
            message: `${r.team}: played ${r.played} but won + drawn + lost = ${r.won + r.drawn + r.lost}`,
          });
        }
        const expected = POINTS.win * r.won + POINTS.draw * r.drawn;
        if (r.points !== expected) {
          ctx.addIssue({
            code: 'custom',
            path: ['rows', i, 'points'],
            message: `${r.team}: points ${r.points} but ${POINTS.win} x won + ${POINTS.draw} x drawn = ${expected}`,
          });
        }
      });
    }),
});

const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '*.md' }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().min(1).max(100),
        date: isoDate,
        author: z.string().min(1),
        cover: z.object({ src: image(), alt: z.string().min(1, 'Cover images need alt text') }).strict().optional(),
        summary: z.string().min(1).max(200),
        match: reference('matches').optional(),
        placeholder,
      })
      .strict(),
});

const sponsors = defineCollection({
  loader: file('src/content/sponsors.json'),
  schema: ({ image }) =>
    z
      .object({
        id: slug,
        name: z.string().min(1),
        logo: image(),
        url: z.url(),
        tier: z.enum(['principal', 'partner', 'supporter']),
        placeholder,
      })
      .strict(),
});

export const collections = { competitions, seasons, players, matches, tables, posts, sponsors };
