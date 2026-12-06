// Shared API types between client and server

export type PostKind = 'daily' | 'board' | 'hub';

export type PuzzleView = {
  key: string; // 'd{n}' or 'b{id}'
  kind: PostKind;
  code: string;
  par: number;
  title: string;
  subtitle: string;
  day?: number;
  difficulty?: string;
  pips?: number;
  live?: boolean;
  author?: string;
  authorAvatar?: string;
  likes?: number;
  liked?: boolean;
};

export type UserStats = {
  solved: number;
  threeStars: number;
  streak: number;
  maxStreak: number;
  boardsBuilt: number;
  architect: boolean;
  lastDay: number;
};

export type ResultData = {
  tilts: number;
  timeMs: number | null; // null = the server could not verify the time
  stars: 1 | 2 | 3;
  undos: number;
  hints: number;
  shared: boolean;
  rank?: number;
};

export type CommunityStats = {
  solvers: number;
  parHitters: number;
  marbles: number;
  first?: string;
  firstAvatar?: string;
};

export type PickInfo = {
  boardId: string;
  title: string;
  author: string;
  par: number;
  postId?: string;
  code?: string;
};

export type InitResponse = {
  status: 'ok';
  postKind: PostKind;
  username: string | null;
  today: number;
  msUntilNext: number;
  todayPostId?: string;
  puzzle?: PuzzleView;
  stats?: UserStats;
  result?: ResultData;
  community?: CommunityStats;
  histogram?: Record<string, number>;
  pick?: PickInfo;
  hintsUsed?: number; // hints this player has taken on this board, as the server recorded them
  subreddit: string;
  joined: boolean; // joined the subreddit through the game's Join button
  seenTutorial: boolean;
};

export type CompleteRequest = {
  key: string;
  moves: string;
  timeMs: number; // ignored by the server, which times the solve itself
  undos: number;
  hints: number; // the server uses the larger of this and its own record
};

export type HintResponse = { status: 'ok'; dir: 'U' | 'D' | 'L' | 'R' | null; hints: number };

export type CompleteResponse = {
  status: 'ok';
  tilts: number;
  timeMs: number | null;
  hints: number;
  stars: 1 | 2 | 3;
  newBest: boolean;
  rank: number;
  streak?: number; // set when this solve counted toward the live-day streak
  maxStreak?: number;
  community: CommunityStats;
  histogram: Record<string, number>;
};

export type LeaderboardRow = {
  rank: number;
  username: string;
  avatar?: string;
  tilts: number;
  hinted?: boolean;
  timeMs: number | null;
};

export type LeaderboardResponse = {
  status: 'ok';
  rows: LeaderboardRow[];
  me?: LeaderboardRow;
};

export type PublishRequest = {
  code: string;
  title: string;
  solution: string;
};

export type PublishResponse = {
  status: 'ok';
  boardId: string;
  postId: string;
  par: number;
  solverPar?: number;
  message?: string;
};

export type DaySummary = {
  day: number;
  label: string;
  code: string;
  par: number;
  solvers: number;
  postId: string;
  yourStars?: 1 | 2 | 3;
};

export type BoardSummary = {
  id: string;
  title: string;
  author: string;
  par: number;
  likes: number;
  code: string;
  postId?: string;
  liked?: boolean;
  authorAvatar?: string;
};

export type HubResponse = {
  status: 'ok';
  today: number;
  days: DaySummary[];
  topBoards: BoardSummary[];
  newBoards: BoardSummary[];
};

export type ErrorResponse = {
  status: 'error';
  message: string;
};

// Realtime message shape
export type RealtimeMsg = {
  u: string;
  avatar?: string;
  tilts: number;
  stars: number;
  solvers: number;
  marbles: number;
};

export type TiltyardPostData = {
  kind: PostKind;
  day?: number;
  boardId?: string;
};
