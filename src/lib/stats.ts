// Derived statistics. Pure functions over plain data: no I/O, no clock reads
// (callers pass `now`), no Astro imports. Unit-tested in stats.test.ts.
//
// Rules:
// - Only matches with status "played" count. Forfeits, postponements and
//   abandoned games carry no score and are excluded from every figure.
// - A player named in the starters or subs counts as having appeared.
// - Own goals count towards the team score but towards no player.

import type { Match, Outcome, PlayerStats, SeasonRecord } from './types';

type Played = Match & { status: 'played'; score: { for: number; against: number } };

export function isPlayed(m: Match): m is Played {
  return m.status === 'played' && m.score !== undefined;
}

const byKickoff = (a: Match, b: Match) => a.kickoff.getTime() - b.kickoff.getTime();

/** Played matches, oldest first. */
export function playedMatches(matches: readonly Match[]): Played[] {
  return matches.filter(isPlayed).sort(byKickoff);
}

export function outcome(m: Played): Outcome {
  if (m.score.for > m.score.against) return 'W';
  if (m.score.for < m.score.against) return 'L';
  return 'D';
}

export function teamRecord(matches: readonly Match[]): SeasonRecord {
  const rec: SeasonRecord = { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0 };
  for (const m of playedMatches(matches)) {
    rec.played += 1;
    rec.goalsFor += m.score.for;
    rec.goalsAgainst += m.score.against;
    const o = outcome(m);
    if (o === 'W') rec.won += 1;
    else if (o === 'D') rec.drawn += 1;
    else rec.lost += 1;
  }
  return rec;
}

/** The last `n` results, oldest first, e.g. ['W', 'D', 'L', 'W', 'W']. */
export function form(matches: readonly Match[], n = 5): Outcome[] {
  return playedMatches(matches).slice(-n).map(outcome);
}

export function playerStats(matches: readonly Match[], playerId: string): PlayerStats {
  const s: PlayerStats = { appearances: 0, starts: 0, goals: 0, assists: 0, motm: 0 };
  for (const m of playedMatches(matches)) {
    const started = m.starters.includes(playerId);
    if (started || m.subs.includes(playerId)) s.appearances += 1;
    if (started) s.starts += 1;
    for (const g of m.goals) {
      if (g.scorer === playerId) s.goals += 1;
      if (g.assist === playerId) s.assists += 1;
    }
    if (m.motm === playerId) s.motm += 1;
  }
  return s;
}

export interface Leader {
  playerIds: string[];
  value: number;
}

function leaderBy(matches: readonly Match[], key: 'goals' | 'assists' | 'motm'): Leader | undefined {
  const counts = new Map<string, number>();
  for (const m of playedMatches(matches)) {
    const ids =
      key === 'goals'
        ? m.goals.map((g) => g.scorer).filter((id) => id !== 'own-goal')
        : key === 'assists'
          ? m.goals.flatMap((g) => (g.assist ? [g.assist] : []))
          : m.motm
            ? [m.motm]
            : [];
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  let best = 0;
  for (const v of counts.values()) best = Math.max(best, v);
  if (best === 0) return undefined;
  const playerIds = [...counts].filter(([, v]) => v === best).map(([id]) => id).sort();
  return { playerIds, value: best };
}

/** Top scorer(s); ties return every player on the top figure. */
export const topScorer = (matches: readonly Match[]) => leaderBy(matches, 'goals');
export const assistsLeader = (matches: readonly Match[]) => leaderBy(matches, 'assists');
export const motmLeader = (matches: readonly Match[]) => leaderBy(matches, 'motm');

/** Next scheduled match at or after `now`. */
export function nextFixture(matches: readonly Match[], now: Date): Match | undefined {
  return [...matches]
    .filter((m) => m.status === 'scheduled' && m.kickoff.getTime() >= now.getTime())
    .sort(byKickoff)[0];
}

/** Every scheduled match at or after `now`, soonest first. */
export function upcoming(matches: readonly Match[], now: Date): Match[] {
  return matches.filter((m) => m.status === 'scheduled' && m.kickoff.getTime() >= now.getTime()).sort(byKickoff);
}

/** Most recent played match. */
export function lastResult(matches: readonly Match[]): Played | undefined {
  return playedMatches(matches).at(-1);
}

/** Per-match log for a player: matches they appeared in, oldest first. */
export function matchLog(matches: readonly Match[], playerId: string) {
  return playedMatches(matches)
    .filter((m) => m.starters.includes(playerId) || m.subs.includes(playerId))
    .map((m) => ({
      match: m,
      started: m.starters.includes(playerId),
      goals: m.goals.filter((g) => g.scorer === playerId).length,
      assists: m.goals.filter((g) => g.assist === playerId).length,
      motm: m.motm === playerId,
    }));
}
