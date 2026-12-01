import { context, redis, reddit } from '@devvit/web/server';
import { decodePuzzle } from '../../shared/engine.ts';
import { solve } from '../../shared/solver.ts';
import type { HubResponse, BoardSummary, DaySummary } from '../../shared/api.ts';
import { dayNumberFor, starsFor } from '../../shared/daily.ts';
import { K } from './store.ts';

type PublishBoardArgs = {
  code: string;
  title: string;
  solution: string;
  authorTilts: number;
  author: string;
};

export async function publishBoard(
  { code, title, solution, authorTilts, author }: PublishBoardArgs,
): Promise<{ boardId: string; postId: string; par: number; solverPar: number | undefined }> {
  const seq = await redis.incrBy(K.boardsSeq, 1);
  const boardId = seq.toString(36);

  const puzzle = decodePuzzle(code);
  let par = authorTilts;
  let solverPar: number | undefined;
  try {
    const result = solve(puzzle, { maxDepth: 30, maxNodes: 250000 });
    if (result) { solverPar = result.par; par = result.par; }
  } catch { /* solver timeout — use author tilts */ }

  let postId = '';
  try {
    const post = await reddit.submitCustomPost({
      title: `Board: ${title} · par ${par}`,
      subredditName: context.subredditName,
      runAs: 'USER',
      userGeneratedContent: {
        text: `${title} — a Tiltyard board by u/${author}. Par ${par}.`,
        imageUrls: [],
      },
      postData: { kind: 'board', boardId },
      textFallback: { text: `${title} — a Tiltyard board by u/${author}. Par ${par}. Open to play.` },
      styles: { backgroundColor: '#173528FF', backgroundColorDark: '#0F241BFF' },
    });
    postId = post.id;
  } catch {
    const post = await reddit.submitCustomPost({
      title: `Board: ${title} by u/${author} · par ${par}`,
      subredditName: context.subredditName,
      postData: { kind: 'board', boardId },
      textFallback: { text: `${title} — a Tiltyard board by u/${author}. Par ${par}. Open to play.` },
      styles: { backgroundColor: '#173528FF', backgroundColorDark: '#0F241BFF' },
    });
    postId = post.id;
  }

  const now = Date.now();
  await redis.hSet(K.board(boardId), {
    code, title, author, par: String(par),
    authorTilts: String(authorTilts), solution, postId, createdAt: String(now),
  });
  await redis.zAdd(K.boardsNew, { member: boardId, score: now });
  await redis.zAdd(K.boardsLikes, { member: boardId, score: 0 });
  await redis.set(K.post(postId), JSON.stringify({ kind: 'board', boardId }));
  await redis.hIncrBy(K.user(author), 'boardsBuilt', 1);

  return { boardId, postId, par, solverPar };
}

export async function likeBoard(
  boardId: string,
  username: string,
): Promise<{ liked: boolean; likes: number }> {
  const existing = await redis.hGet(K.likes(boardId), username);
  let liked: boolean;
  if (existing) {
    await redis.hDel(K.likes(boardId), [username]);
    await redis.zIncrBy(K.boardsLikes, boardId, -1);
    liked = false;
  } else {
    await redis.hSet(K.likes(boardId), { [username]: '1' });
    await redis.zIncrBy(K.boardsLikes, boardId, 1);
    liked = true;
  }
  const likesScore = await redis.zScore(K.boardsLikes, boardId);
  return { liked, likes: Math.max(0, likesScore ?? 0) };
}

export async function getHubData(username?: string): Promise<HubResponse> {
  const today = dayNumberFor(Date.now());
  const dayStart = Math.max(0, today - 13);

  const days: DaySummary[] = [];
  for (let n = today; n >= dayStart; n--) {
    try {
      const raw = await redis.hGetAll(`day:${n}`);
      if (!raw?.['postId']) continue;
      const meta = await redis.hGetAll(`meta:d${n}`);
      let yourStars: 1 | 2 | 3 | undefined;
      if (username) {
        const resRaw = await redis.hGet(`res:d${n}`, username);
        if (resRaw) {
          const res = JSON.parse(resRaw) as { tilts: number };
          const par = parseInt(raw['par'] ?? '0', 10);
          yourStars = starsFor(res.tilts, par);
        }
      }
      days.push({
        day: n,
        label: raw['label'] ?? '',
        code: raw['code'] ?? '',
        par: parseInt(raw['par'] ?? '0', 10),
        solvers: parseInt(meta?.['solvers'] ?? '0', 10),
        postId: raw['postId']!,
        ...(yourStars !== undefined ? { yourStars } : {}),
      });
    } catch { /* skip bad days */ }
  }

  const allByLikes = await redis.zRange(K.boardsLikes, 0, 50, { by: 'rank', reverse: true });
  const cutoff = Date.now() - 14 * 86400_000;
  const topBoards: BoardSummary[] = [];
  for (const entry of allByLikes) {
    if (topBoards.length >= 10) break;
    try {
      const raw = await redis.hGetAll(K.board(entry.member));
      if (!raw?.['code']) continue;
      const createdAt = parseInt(raw['createdAt'] ?? '0', 10);
      if (createdAt < cutoff) continue;
      let liked = false;
      if (username) liked = !!(await redis.hGet(K.likes(entry.member), username));
      topBoards.push({
        id: entry.member,
        title: raw['title'] ?? '',
        author: raw['author'] ?? '',
        par: parseInt(raw['par'] ?? '0', 10),
        likes: entry.score,
        code: raw['code'],
        ...(raw['postId'] !== undefined ? { postId: raw['postId'] } : {}),
        ...(liked ? { liked } : {}),
      });
    } catch { /* skip */ }
  }

  const newest = await redis.zRange(K.boardsNew, 0, 9, { by: 'rank', reverse: true });
  const newBoards: BoardSummary[] = [];
  for (const entry of newest) {
    try {
      const raw = await redis.hGetAll(K.board(entry.member));
      if (!raw?.['code']) continue;
      const likeScore = await redis.zScore(K.boardsLikes, entry.member);
      let liked = false;
      if (username) liked = !!(await redis.hGet(K.likes(entry.member), username));
      newBoards.push({
        id: entry.member,
        title: raw['title'] ?? '',
        author: raw['author'] ?? '',
        par: parseInt(raw['par'] ?? '0', 10),
        likes: likeScore ?? 0,
        code: raw['code'],
        ...(raw['postId'] !== undefined ? { postId: raw['postId'] } : {}),
        ...(liked ? { liked } : {}),
      });
    } catch { /* skip */ }
  }

  return { status: 'ok', days, topBoards, newBoards };
}
