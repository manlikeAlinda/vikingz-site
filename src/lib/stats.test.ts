import { describe, expect, it } from 'vitest';
import {
  assistsLeader,
  form,
  lastResult,
  matchLog,
  motmLeader,
  nextFixture,
  playedMatches,
  playerStats,
  teamRecord,
  topScorer,
  upcoming,
} from './stats';
import type { Goal, Match } from './types';

let seq = 0;
function match(over: Partial<Match> & Pick<Match, 'kickoff'>): Match {
  seq += 1;
  return {
    id: `m${seq}`,
    opponent: 'Opponent',
    side: 'home',
    competition: 'league',
    season: '2026',
    status: 'played',
    starters: ['a', 'b', 'c'],
    subs: ['d'],
    goals: [],
    ...over,
  };
}
const at = (iso: string) => new Date(iso);
const played = (iso: string, f: number, a: number, goals: Goal[] = [], extra: Partial<Match> = {}) =>
  match({ kickoff: at(iso), score: { for: f, against: a }, goals, ...extra });

const season: Match[] = [
  // Deliberately out of order: functions must sort by kick-off.
  played('2026-03-08T15:00:00+03:00', 1, 1, [{ scorer: 'b', assist: 'a' }], { motm: 'b' }),
  played('2026-03-01T15:00:00+03:00', 2, 0, [{ scorer: 'a', assist: 'b' }, { scorer: 'own-goal' }], { motm: 'a' }),
  played('2026-03-15T15:00:00+03:00', 0, 3, [], { motm: 'c' }),
  played('2026-03-22T15:00:00+03:00', 3, 2, [{ scorer: 'a' }, { scorer: 'b', assist: 'd' }, { scorer: 'd', assist: 'b' }], { motm: 'd' }),
  match({ kickoff: at('2026-03-29T15:00:00+03:00'), status: 'postponed' }),
  match({ kickoff: at('2026-04-05T15:00:00+03:00'), status: 'forfeit' }),
  played('2026-04-12T15:00:00+03:00', 1, 0, [{ scorer: 'a', penalty: true }], { motm: 'a', subs: [] }),
  played('2026-04-19T15:00:00+03:00', 2, 2, [{ scorer: 'c' }, { scorer: 'a', assist: 'c' }]),
  match({ kickoff: at('2026-05-03T15:00:00+03:00'), status: 'scheduled' }),
  match({ kickoff: at('2026-04-26T15:00:00+03:00'), status: 'scheduled' }),
];

describe('playedMatches', () => {
  it('keeps only played matches, oldest first', () => {
    const p = playedMatches(season);
    expect(p).toHaveLength(6);
    expect(p.map((m) => m.kickoff.toISOString().slice(0, 10))).toEqual([
      '2026-03-01',
      '2026-03-08',
      '2026-03-15',
      '2026-03-22',
      '2026-04-12',
      '2026-04-19',
    ]);
  });
  it('treats a "played" match without a score as not played', () => {
    expect(playedMatches([match({ kickoff: at('2026-01-01T00:00:00Z') })])).toEqual([]);
  });
});

describe('teamRecord', () => {
  it('counts W-D-L and goals from played matches only', () => {
    expect(teamRecord(season)).toEqual({ played: 6, won: 3, drawn: 2, lost: 1, goalsFor: 9, goalsAgainst: 8 });
  });
  it('is all zeros with no matches', () => {
    expect(teamRecord([])).toEqual({ played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0 });
  });
});

describe('form', () => {
  it('returns the last five results, oldest first', () => {
    expect(form(season)).toEqual(['D', 'L', 'W', 'W', 'D']);
  });
  it('returns fewer when fewer have been played', () => {
    expect(form(season.slice(0, 2))).toEqual(['W', 'D']);
  });
  it('honours n', () => {
    expect(form(season, 2)).toEqual(['W', 'D']);
  });
});

describe('playerStats', () => {
  it('counts appearances, starts, goals, assists and MOTM', () => {
    expect(playerStats(season, 'a')).toEqual({ appearances: 6, starts: 6, goals: 4, assists: 1, motm: 2 });
    expect(playerStats(season, 'd')).toEqual({ appearances: 5, starts: 0, goals: 1, assists: 1, motm: 1 });
  });
  it('never credits own goals to a player', () => {
    const total = ['a', 'b', 'c', 'd'].reduce((n, id) => n + playerStats(season, id).goals, 0);
    expect(total).toBe(8); // 9 goals for, one of them an own goal
  });
  it('ignores postponed and forfeited matches', () => {
    const onlyVoid = season.filter((m) => m.status !== 'played');
    expect(playerStats(onlyVoid, 'a')).toEqual({ appearances: 0, starts: 0, goals: 0, assists: 0, motm: 0 });
  });
});

describe('leaders', () => {
  it('finds the top scorer', () => {
    expect(topScorer(season)).toEqual({ playerIds: ['a'], value: 4 });
  });
  it('returns every player on a tie, sorted', () => {
    expect(assistsLeader(season)).toEqual({ playerIds: ['b'], value: 2 });
    const tie = [played('2026-01-01T15:00:00+03:00', 2, 0, [{ scorer: 'c' }, { scorer: 'b' }])];
    expect(topScorer(tie)).toEqual({ playerIds: ['b', 'c'], value: 1 });
  });
  it('counts MOTM awards', () => {
    expect(motmLeader(season)).toEqual({ playerIds: ['a'], value: 2 });
  });
  it('is undefined when nobody has scored', () => {
    expect(topScorer([played('2026-01-01T15:00:00+03:00', 0, 0)])).toBeUndefined();
    expect(topScorer([played('2026-01-01T15:00:00+03:00', 1, 0, [{ scorer: 'own-goal' }])])).toBeUndefined();
  });
});

describe('fixtures', () => {
  const now = at('2026-04-20T12:00:00+03:00');
  it('picks the soonest scheduled match after now', () => {
    expect(nextFixture(season, now)?.kickoff.toISOString()).toBe('2026-04-26T12:00:00.000Z');
  });
  it('includes a match kicking off exactly now', () => {
    expect(nextFixture(season, at('2026-04-26T15:00:00+03:00'))?.kickoff.toISOString()).toBe('2026-04-26T12:00:00.000Z');
  });
  it('is undefined once every fixture has passed', () => {
    expect(nextFixture(season, at('2026-06-01T00:00:00+03:00'))).toBeUndefined();
  });
  it('lists upcoming matches soonest first', () => {
    expect(upcoming(season, now).map((m) => m.kickoff.toISOString().slice(0, 10))).toEqual(['2026-04-26', '2026-05-03']);
  });
  it('returns the latest played match as the last result', () => {
    expect(lastResult(season)?.score).toEqual({ for: 2, against: 2 });
    expect(lastResult([])).toBeUndefined();
  });
});

describe('matchLog', () => {
  it('lists the matches a player appeared in with their contributions', () => {
    const log = matchLog(season, 'd');
    expect(log).toHaveLength(5);
    expect(log.find((e) => e.goals > 0)).toMatchObject({ started: false, goals: 1, assists: 1, motm: true });
  });
});
