import { context, redis, reddit } from '@devvit/web/server';
import type { HubResponse, BoardSummary, DaySummary } from '../../shared/api.ts';
import { dayNumberFor, starsFor } from '../../shared/daily.ts';
import { K } from './store.ts';
import { setPostFlairText, difficultyFlairColour } from './native.ts';

type PublishBoardArgs = {
  code: string;
  title: string;
  solution: string;
  authorTilts: number;
  author: string;
  par: number;
};

export async function publishBoard(
  { code, title, solution, authorTilts, author, par }: PublishBoardArgs,
): Promise<{ boardId: string; postId: string }> {
  const seq = await redis.incrBy(K.boardsSeq, 1);
  const boardId = seq.toString(36);

  let postId = '';
  try {
    const post = await reddit.submitCustomPost({
      title: `Board: ${title} · par ${par}`,
      subredditName: context.subredditName,
      runAs: 'USER',
      userGeneratedContent: {
        text: `${title} — a Tiltyard Daily board by u/${author}. Par ${par}.`,
        imageUrls: [],
      },
      postData: { kind: 'board', boardId },
      textFallback: { text: `${title} — a Tiltyard Daily board by u/${author}. Par ${par}. Open to play.` },
      styles: { backgroundColor: '#173528FF', backgroundColorDark: '#0F241BFF' },
    });
    postId = post.id;
  } catch {
    const post = await reddit.submitCustomPost({
      title: `Board: ${title} by u/${author} · par ${par}`,
      subredditName: context.subredditName,
      postData: { kind: 'board', boardId },
      textFallback: { text: `${title} — a Tiltyard Daily board by u/${author}. Par ${par}. Open to play.` },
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
  await setPostFlairText(postId, 'Community board', '#8A6A2F');

  return { boardId, postId };
}

export async function likeBoard(
  boardId: string,
  username: string,
): Promise<{ liked: boolean; likes: number }> {
  // hSetNX / hDel each report whether they changed anything, so a double tap cannot count twice.
  let liked: boolean;
  if (await redis.hSetNX(K.likes(boardId), username, '1')) {
    await redis.zIncrBy(K.boardsLikes, boardId, 1);
    liked = true;
  } else {
    if (await redis.hDel(K.likes(boardId), [username])) await redis.zIncrBy(K.boardsLikes, boardId, -1);
    liked = false;
  }
  const likesScore = await redis.zScore(K.boardsLikes, boardId);
  return { liked, likes: Math.max(0, likesScore ?? 0) };
}

async function authorAvatar(author: string | undefined): Promise<{ authorAvatar?: string }> {
  const url = author ? await redis.get(K.avatar(author)) : undefined;
  return url && url !== 'none' ? { authorAvatar: url } : {}; // 'none' = player has no snoovatar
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
          const res = JSON.parse(resRaw) as { tilts: number; hints?: number };
          const par = parseInt(raw['par'] ?? '0', 10);
          yourStars = starsFor(res.tilts, par, res.hints ?? 0);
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
        ...(await authorAvatar(raw['author'])),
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
        ...(await authorAvatar(raw['author'])),
        ...(raw['postId'] !== undefined ? { postId: raw['postId'] } : {}),
        ...(liked ? { liked } : {}),
      });
    } catch { /* skip */ }
  }

  return { status: 'ok', today, days, topBoards, newBoards };
}

// Rebuilds "hit par" counts from stored results, so counts made before hinted solves were excluded get corrected.
export async function recountParHitters(): Promise<string> {
  const today = dayNumberFor(Date.now());
  const keys: Array<{ key: string; par: number }> = [];
  for (let n = Math.max(0, today - 13); n <= today; n++) {
    const par = await redis.hGet(K.day(n), 'par');
    if (par) keys.push({ key: `d${n}`, par: parseInt(par, 10) });
  }
  for (const b of await redis.zRange(K.boardsNew, 0, -1, { by: 'rank' })) {
    const par = await redis.hGet(K.board(b.member), 'par');
    if (par) keys.push({ key: `b${b.member}`, par: parseInt(par, 10) });
  }
  let summary = `no results for today (d${today})`;
  for (const { key, par } of keys) {
    const results = Object.entries((await redis.hGetAll(K.res(key))) ?? {}).flatMap(([user, raw]) => {
      try { return [{ user, ...(JSON.parse(raw) as { tilts: number; hints?: number; stars: number }) }]; } catch { return []; }
    });
    if (results.length === 0) continue;
    // Bring stored stars in line with the rule that a hinted solve tops out at 2 stars.
    for (const r of results) {
      const stars = starsFor(r.tilts, par, r.hints ?? 0);
      if (stars === r.stars) continue;
      const { user, ...saved } = r;
      await redis.hSet(K.res(key), { [user]: JSON.stringify({ ...saved, stars }) });
      if (r.stars === 3) await redis.hIncrBy(K.user(user), 'threeStars', -1);
    }
    const hitters = results.filter(r => r.tilts <= par && !r.hints).length;
    await redis.hSet(K.meta(key), { parHitters: String(hitters) });
    if (key === `d${today}`) {
      summary = `#${today + 1}: ${results.length} solved, hints [${results.map(r => r.hints ?? 0).join(', ')}], hit par ${hitters}`;
    }
  }
  return summary;
}

/** Runs the recount (hit-par counts and hinted stars) once per version bump of the flag: the first request after deploy claims the flag. */
export async function runMigrations(): Promise<void> {
  // Give posts made before post flair existed their flair: each recent daily its difficulty, the hub "The Yard".
  if (await redis.hSetNX('migrations', 'postFlair-v1', String(Date.now()))) {
    const today = dayNumberFor(Date.now());
    for (let n = Math.max(0, today - 13); n <= today; n++) {
      const day = await redis.hGetAll(K.day(n));
      if (day?.['postId'] && day['label']) await setPostFlairText(day['postId'], day['label'], difficultyFlairColour(day['label']));
    }
    const hub = await redis.get(K.hubPostId);
    if (hub) await setPostFlairText(hub, 'The Yard');
    for (const b of await redis.zRange(K.boardsNew, 0, -1, { by: 'rank' })) {
      const postId = await redis.hGet(K.board(b.member), 'postId');
      if (postId) await setPostFlairText(postId, 'Community board', '#8A6A2F');
    }
  }
  if (!(await redis.hSetNX('migrations', 'parHitters-v2', String(Date.now())))) return;
  try {
    await recountParHitters();
    console.log('[tiltyarddaily] parHitters recount done');
  } catch (err) {
    console.error('[tiltyarddaily] parHitters recount error', err);
    await redis.hDel('migrations', ['parHitters-v2']); // let the next request retry
  }
}
