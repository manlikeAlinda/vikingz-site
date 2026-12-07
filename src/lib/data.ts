// Loads every collection once per build, runs the cross-collection checks
// that a single entry's schema cannot, and maps entries to the plain shapes
// used by the stats module. Any failure throws, so the build stops with the
// file and field named.
import { getCollection, type CollectionEntry } from 'astro:content';
import type { Match } from './types';

export type PlayerEntry = CollectionEntry<'players'>;
export type MatchEntry = CollectionEntry<'matches'>;
export type PostEntry = CollectionEntry<'posts'>;

function where(entry: { id: string; filePath?: string | undefined }, collection: string): string {
  return entry.filePath ?? `src/content/${collection} (id "${entry.id}")`;
}

async function load() {
  const [competitions, seasons, players, matchEntries, tables, posts, sponsors] = await Promise.all([
    getCollection('competitions'),
    getCollection('seasons'),
    getCollection('players'),
    getCollection('matches'),
    getCollection('tables'),
    getCollection('posts'),
    getCollection('sponsors'),
  ]);

  const errors: string[] = [];
  const ids = {
    competitions: new Set(competitions.map((e) => e.id)),
    seasons: new Set(seasons.map((e) => e.id)),
    players: new Set(players.map((e) => e.id)),
    matches: new Set(matchEntries.map((e) => e.id)),
  };
  const need = (set: Set<string>, id: string, file: string, field: string, kind: string) => {
    if (!set.has(id)) errors.push(`${file}: ${field} refers to ${kind} "${id}", which does not exist`);
  };

  // Players: shirt numbers unique among active players.
  const shirts = new Map<number, string>();
  for (const p of players) {
    const file = where(p, 'players');
    need(ids.seasons, p.data.joinedSeason.id, file, 'joinedSeason', 'season');
    if (!p.data.active) continue;
    const clash = shirts.get(p.data.number);
    if (clash) errors.push(`${file}: number ${p.data.number} is already worn by active player "${clash}"`);
    else shirts.set(p.data.number, p.id);
  }

  // Matches: every reference resolves; filename follows YYYY-MM-DD-opponent.
  for (const m of matchEntries) {
    const file = where(m, 'matches');
    const d = m.data;
    need(ids.competitions, d.competition.id, file, 'competition', 'competition');
    need(ids.seasons, d.season.id, file, 'season', 'season');
    d.lineup.starters.forEach((r, i) => need(ids.players, r.id, file, `lineup.starters[${i}]`, 'player'));
    d.lineup.subs.forEach((r, i) => need(ids.players, r.id, file, `lineup.subs[${i}]`, 'player'));
    d.goals.forEach((g, i) => {
      if (g.scorer !== 'own-goal') need(ids.players, g.scorer.id, file, `goals[${i}].scorer`, 'player');
      if (g.assist) need(ids.players, g.assist.id, file, `goals[${i}].assist`, 'player');
    });
    if (d.motm) need(ids.players, d.motm.id, file, 'motm', 'player');
    if (!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(m.id)) {
      errors.push(`${file}: file name must be YYYY-MM-DD-opponent.md`);
    }
    const season = seasons.find((s) => s.id === d.season.id);
    if (season && (d.kickoff < season.data.start || d.kickoff > new Date(season.data.end.getTime() + 86_400_000))) {
      errors.push(`${file}: kickoff falls outside season "${season.id}"`);
    }
  }

  for (const t of tables) {
    need(ids.seasons, t.id, where(t, 'tables'), 'file name', 'season');
  }
  for (const p of posts) {
    if (p.data.match) need(ids.matches, p.data.match.id, where(p, 'posts'), 'match', 'match');
  }

  if (errors.length > 0) {
    throw new Error(`Content check failed:\n  - ${errors.join('\n  - ')}`);
  }

  const matches: Match[] = matchEntries.map((m) => ({
    id: m.id,
    kickoff: m.data.kickoff,
    opponent: m.data.opponent,
    side: m.data.side,
    competition: m.data.competition.id,
    season: m.data.season.id,
    status: m.data.status,
    score: m.data.score,
    starters: m.data.lineup.starters.map((r) => r.id),
    subs: m.data.lineup.subs.map((r) => r.id),
    goals: m.data.goals.map((g) => ({
      scorer: g.scorer === 'own-goal' ? 'own-goal' : g.scorer.id,
      minute: g.minute,
      penalty: g.penalty,
      assist: g.assist?.id,
    })),
    motm: m.data.motm?.id,
  }));

  const hasPlaceholders = [competitions, seasons, players, matchEntries, tables, posts, sponsors].some((c) =>
    c.some((e) => e.data.placeholder),
  );

  const sortedPosts = [...posts].sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
  const sortedSeasons = [...seasons].sort((a, b) => b.data.start.getTime() - a.data.start.getTime());

  return {
    competitions,
    seasons: sortedSeasons,
    players,
    matchEntries,
    matches,
    tables,
    posts: sortedPosts,
    sponsors,
    hasPlaceholders,
    competitionName: (id: string) => competitions.find((c) => c.id === id)?.data.name ?? id,
    player: (id: string) => players.find((p) => p.id === id),
    matchEntry: (id: string) => matchEntries.find((m) => m.id === id),
  };
}

let cache: ReturnType<typeof load> | undefined;
export function getData() {
  cache ??= load();
  return cache;
}
