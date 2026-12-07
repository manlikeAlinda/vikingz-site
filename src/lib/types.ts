// Plain data shapes used by the stats module. Kept free of Astro imports so
// the stats functions are pure and testable with Vitest.

export type MatchStatus = 'scheduled' | 'played' | 'postponed' | 'abandoned' | 'forfeit';
export type Outcome = 'W' | 'D' | 'L';

export interface Goal {
  /** Player id, or 'own-goal' for an opponent's own goal. */
  scorer: string;
  minute?: number | undefined;
  penalty?: boolean | undefined;
  assist?: string | undefined;
}

export interface Match {
  id: string;
  kickoff: Date;
  opponent: string;
  side: 'home' | 'away';
  competition: string;
  season: string;
  status: MatchStatus;
  score?: { for: number; against: number } | undefined;
  starters: string[];
  subs: string[];
  goals: Goal[];
  motm?: string | undefined;
}

export interface PlayerStats {
  appearances: number;
  starts: number;
  goals: number;
  assists: number;
  motm: number;
}

export interface SeasonRecord {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
}
