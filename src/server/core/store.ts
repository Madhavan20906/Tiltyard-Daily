import type { UserStats, CommunityStats } from '../../shared/api.ts';

export const K = {
  day: (n: number) => `day:${n}`,
  shareLock: (key: string) => `sharelock:${key}`,
  days: 'days',
  today: 'today',
  post: (id: string) => `post:${id}`,
  res: (key: string) => `res:${key}`,
  hist: (key: string) => `hist:${key}`,
  meta: (key: string) => `meta:${key}`,
  lb: (key: string) => `lb:${key}`,
  hints: (key: string) => `hints:${key}`, // username -> hints taken (never decreases)
  start: (key: string) => `start:${key}`, // username -> ms when they first opened the board
  user: (name: string) => `user:${name}`,
  avatar: (name: string) => `avatar:${name}`,
  board: (id: string) => `board:${id}`,
  boardsSeq: 'boards:seq',
  boardsNew: 'boards:new',
  boardsLikes: 'boards:likes',
  boardsFeatured: 'boards:featured',
  likes: (id: string) => `likes:${id}`,
  rl: (what: string, user: string) => `rl:${what}:${user}`,
  hubPostId: 'hub:postId',
};

export function liveStreak(stats: UserStats, today: number): number {
  if (stats.lastDay < today - 1) return 0;
  return stats.streak;
}

export function parseUserStats(raw: Record<string, string>): UserStats {
  return {
    solved: parseInt(raw['solved'] ?? '0', 10),
    threeStars: parseInt(raw['threeStars'] ?? '0', 10),
    streak: parseInt(raw['streak'] ?? '0', 10),
    maxStreak: parseInt(raw['maxStreak'] ?? '0', 10),
    boardsBuilt: parseInt(raw['boardsBuilt'] ?? '0', 10),
    architect: raw['architect'] === '1',
    lastDay: parseInt(raw['lastDay'] ?? '-999', 10),
  };
}

export function parseCommunityStats(raw: Record<string, string>): CommunityStats {
  return {
    solvers: parseInt(raw['solvers'] ?? '0', 10),
    parHitters: parseInt(raw['parHitters'] ?? '0', 10),
    marbles: parseInt(raw['marbles'] ?? '0', 10),
    ...(raw['first'] !== undefined ? { first: raw['first'] } : {}),
  };
}

// Any hinted solve ranks after every unhinted one; within each group fewer tilts, then faster time, wins.
export function lbScore(tilts: number, timeMs: number, hinted = false): number {
  return (hinted ? 1e12 : 0) + tilts * 10_000_000 + Math.min(Math.round(timeMs / 10), 9_999_999);
}

export function decodeLbScore(score: number): { tilts: number; timeMs: number; hinted: boolean } {
  const hinted = score >= 1e12;
  const s = hinted ? score - 1e12 : score;
  return { tilts: Math.floor(s / 10_000_000), timeMs: (s % 10_000_000) * 10, hinted };
}
