import { Hono } from 'hono';
import { context, redis, reddit, settings, realtime } from '@devvit/web/server';
import { replay, decodePuzzle, validatePuzzle } from '../../shared/engine.ts';
import { hintFrom } from '../../shared/solver.ts';
import { dayNumberFor, msUntilNextDay, starsFor, WEEKDAY_NAMES, DIFFICULTY_PIPS, dateForDay } from '../../shared/daily.ts';
import type {
  InitResponse, CompleteRequest, CompleteResponse, LeaderboardResponse, LeaderboardRow,
  PublishRequest, PublishResponse, ErrorResponse, TiltyardPostData, PuzzleView,
  UserStats, ResultData, CommunityStats, HintResponse,
} from '../../shared/api.ts';
import { refreshAvatar, scoreThread } from '../core/native.ts';
import { K, liveStreak, parseUserStats, parseCommunityStats, lbScore, decodeLbScore } from '../core/store.ts';
import { ensureDaily } from '../core/days.ts';
import { publishBoard, likeBoard, getHubData, runMigrations } from '../core/boards.ts';
import { setStreakFlair } from '../core/flair.ts';


const router = new Hono();

/**
 * Stores the player's snoovatar for 30 days. context.snoovatar is experimental and often empty, so fall back to
 * reddit.getSnoovatarUrl; a player with no snoovatar is remembered for a day so we don't ask Reddit on every load.
 */
async function ensureAvatar(username: string, fromContext: string | undefined): Promise<string | undefined> {
  if (fromContext) {
    await redis.set(K.avatar(username), fromContext);
    await redis.expire(K.avatar(username), 30 * 86400);
    return fromContext;
  }
  const stored = await redis.get(K.avatar(username));
  if (stored) return stored === 'none' ? undefined : stored;
  return refreshAvatar(username);
}

/** Reads a stored avatar, treating the "no snoovatar" marker as none. */
async function storedAvatar(username: string): Promise<string | undefined> {
  const v = await redis.get(K.avatar(username));
  return v && v !== 'none' ? v : undefined;
}

/** Adds the first solver's snoovatar, when we have it, so "First to sink" can show their face. */
async function withFirstAvatar(c: CommunityStats): Promise<CommunityStats> {
  if (!c.first) return c;
  const url = await storedAvatar(c.first);
  return url ? { ...c, firstAvatar: url } : c;
}

/** Keeps flair honest: a streak that broke since the last solve resets the flair once, instead of showing the old count. */
async function resetBrokenStreakFlair(username: string, raw: Record<string, string>, today: number): Promise<void> {
  const stats = parseUserStats(raw);
  if (stats.streak < 2 || liveStreak(stats, today) !== 0) return;
  if (raw['flairResetFor'] === String(stats.lastDay)) return; // already reset for this broken streak
  if ((await settings.get('streakFlair')) === false) return;
  await redis.hSet(K.user(username), { flairResetFor: String(stats.lastDay) });
  await setStreakFlair(username, 0, stats.architect);
}

const MARBLE_EMOJI = ['🟠', '🔵', '🟡', '🟣'];
const STAR_EMOJI = ['⭐', '⭐⭐', '⭐⭐⭐'];

// --- GET /api/init ---
router.get('/init', async (c) => {
  try {
    await runMigrations();
    const { username, postId, postData, snoovatar } = context;
    const today = dayNumberFor(Date.now());

    let kind: TiltyardPostData['kind'] = 'hub';
    let dayN: number | undefined;
    let boardId: string | undefined;

    const pd = postData as TiltyardPostData | undefined;
    if (pd?.kind) {
      kind = pd.kind;
      dayN = pd.day;
      boardId = pd.boardId;
    } else if (postId) {
      try {
        const stored = await redis.get(K.post(postId));
        if (stored) {
          const parsed = JSON.parse(stored) as TiltyardPostData;
          kind = parsed.kind;
          dayN = parsed.day;
          boardId = parsed.boardId;
        }
      } catch { /* fallback hub */ }
    }

    if (username) {
      try { await ensureAvatar(username, snoovatar); } catch (err) { console.error('[tiltyarddaily] avatar error', err); }
    }

    let puzzle: PuzzleView | undefined;
    let todayPostId: string | undefined;

    // The hub shows today's board and its live jar, so it loads today's daily too.
    if (kind === 'daily' || kind === 'hub') {
      const n = kind === 'hub' ? today : dayN ?? today;
      let dayRaw: Record<string, string> | null = await redis.hGetAll(K.day(n));
      if (!dayRaw?.['code']) {
        const created = await ensureDaily(n);
        dayRaw = created ? await redis.hGetAll(K.day(n)) : null;
      }
      if (dayRaw?.['code']) {
        const d = dateForDay(n);
        const utcDay = d.getUTCDay();
        const weekdayIdx = utcDay === 0 ? 6 : utcDay - 1;
        const weekday = WEEKDAY_NAMES[weekdayIdx]!;
        const label = dayRaw['label'] ?? '';
        puzzle = {
          key: `d${n}`,
          kind: 'daily',
          code: dayRaw['code'],
          par: parseInt(dayRaw['par'] ?? '0', 10),
          title: `Tiltyard Daily #${n + 1}`,
          subtitle: `${weekday} · ${d.toLocaleString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`,
          day: n,
          difficulty: label,
          pips: DIFFICULTY_PIPS[label] ?? 1,
          live: n === today,
        };
        todayPostId = dayRaw['postId'];
      }
    } else if (kind === 'board' && boardId) {
      const raw = await redis.hGetAll(K.board(boardId));
      if (raw?.['code']) {
        const likeScore = await redis.zScore(K.boardsLikes, boardId);
        let liked = false;
        if (username) liked = !!(await redis.hGet(K.likes(boardId), username));
        puzzle = {
          key: `b${boardId}`,
          kind: 'board',
          code: raw['code'],
          par: parseInt(raw['par'] ?? '0', 10),
          title: raw['title'] ?? 'Community Board',
          subtitle: `by u/${raw['author'] ?? ''}`,
          ...(raw['author'] !== undefined ? { author: raw['author'] } : {}),
          ...(raw['author'] ? await storedAvatar(raw['author']).then(u => (u ? { authorAvatar: u } : {})) : {}),
          likes: likeScore ?? 0,
          ...(liked ? { liked } : {}),
        };
      }
    }

    let stats: UserStats | undefined;
    let result: ResultData | undefined;
    let hintsUsed = 0;
    let seenTutorial = false;
    let joined = false;

    if (username) {
      const userRaw = await redis.hGetAll(K.user(username));
      if (userRaw) {
        const parsed = parseUserStats(userRaw);
        stats = { ...parsed, streak: liveStreak(parsed, today) }; // a missed day shows 0, not the old count
        seenTutorial = userRaw['tutorial'] === '1';
        joined = userRaw['joined'] === '1';
        try { await resetBrokenStreakFlair(username, userRaw, today); } catch (err) { console.error('[tiltyarddaily] flair reset error', err); }
      }
      if (puzzle) {
        hintsUsed = parseInt((await redis.hGet(K.hints(puzzle.key), username)) ?? '0', 10);
        const resRaw = await redis.hGet(K.res(puzzle.key), username);
        if (resRaw) {
          const r = JSON.parse(resRaw) as ResultData;
          const rank = await redis.zRank(K.lb(puzzle.key), username);
          result = { ...r, rank: (rank ?? 0) + 1 };
        }
      }
    }

    let community: CommunityStats | undefined;
    let histogram: Record<string, number> | undefined;
    if (puzzle) {
      const metaRaw = await redis.hGetAll(K.meta(puzzle.key));
      community = await withFirstAvatar(parseCommunityStats(metaRaw ?? {}));
      histogram = parseHistogram((await redis.hGetAll(K.hist(puzzle.key))) ?? {});
    }

    if (!todayPostId) {
      todayPostId = (await redis.hGet(K.day(today), 'postId')) ?? undefined;
    }

    let pick: InitResponse['pick'];
    if (kind === 'daily' && dayN !== undefined) {
      const dayRaw = await redis.hGetAll(K.day(dayN));
      if (dayRaw?.['pickBoardId']) {
        const pickPostId = dayRaw['pickPostId'];
        const pickCode = dayRaw['pickBoardId']
          ? (await redis.hGet(K.board(dayRaw['pickBoardId']), 'code')) ?? undefined
          : undefined;
        pick = {
          boardId: dayRaw['pickBoardId'],
          title: dayRaw['pickTitle'] ?? '',
          author: dayRaw['pickAuthor'] ?? '',
          par: parseInt(dayRaw['pickPar'] ?? '0', 10),
          ...(pickPostId !== undefined ? { postId: pickPostId } : {}),
          ...(pickCode !== undefined ? { code: pickCode } : {}),
        };
      }
    }

    console.log(`[tiltyarddaily] event: open ${kind}${puzzle ? ` ${puzzle.key}` : ''} by ${username ?? 'logged-out'}${result ? ' (already solved)' : ''}${seenTutorial ? '' : ' (tutorial pending)'}`);
    return c.json<InitResponse>({
      status: 'ok',
      postKind: kind,
      username: username ?? null,
      today,
      msUntilNext: msUntilNextDay(),
      ...(todayPostId !== undefined ? { todayPostId } : {}),
      ...(puzzle !== undefined ? { puzzle } : {}),
      ...(stats !== undefined ? { stats } : {}),
      ...(result !== undefined ? { result } : {}),
      ...(community !== undefined ? { community } : {}),
      ...(histogram !== undefined ? { histogram } : {}),
      ...(pick !== undefined ? { pick } : {}),
      ...(hintsUsed > 0 ? { hintsUsed } : {}),
      subreddit: context.subredditName ?? '',
      joined,
      seenTutorial,
    });
  } catch (err) {
    console.error('[tiltyarddaily] /init error', err);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to load' }, 500);
  }
});

// --- POST /api/complete ---
router.post('/complete', async (c) => {
  try {
    const { username, snoovatar } = context;
    if (!username) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Log in to save your result' }, 401);
    }

    const body = await c.req.json<CompleteRequest>();
    const { key, moves, undos, hints } = body;

    if (typeof key !== 'string' || typeof moves !== 'string' || !/^[UDLR]{1,999}$/.test(moves)) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Invalid moves' }, 400);
    }

    let code: string | undefined;
    let par: number;
    let isDaily = false;
    let dayN: number | undefined;
    let isLive = false;

    if (key.startsWith('d')) {
      isDaily = true;
      dayN = parseInt(key.slice(1), 10);
      const raw = await redis.hGetAll(K.day(dayN));
      code = raw?.['code'];
      par = parseInt(raw?.['par'] ?? '0', 10);
      const now = Date.now();
      const today = dayNumberFor(now);
      // A board started before midnight UTC and finished within 15 minutes after still counts as live.
      isLive = dayN === today || (dayN === today - 1 && msUntilNextDay(now) > 86400_000 - 15 * 60_000);
    } else if (key.startsWith('b')) {
      const boardId = key.slice(1);
      const raw = await redis.hGetAll(K.board(boardId));
      code = raw?.['code'];
      par = parseInt(raw?.['par'] ?? '0', 10);
    } else {
      return c.json<ErrorResponse>({ status: 'error', message: 'Invalid key' }, 400);
    }

    if (!code) return c.json<ErrorResponse>({ status: 'error', message: 'Puzzle not found' }, 404);

    const puzzle = decodePuzzle(code);
    const res = replay(puzzle, moves);
    if (!res.won) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Solution does not win' }, 400);
    }

    const tilts = res.effective;
    // Only the server's clock counts: from the first time this player opened the board until now.
    // No start record (its request never arrived) means the time is unverified: stored as null, shown as "—",
    // and ranked after every verified time with the same tilts. The device's own time is never used.
    const startedAt = parseInt((await redis.hGet(K.start(key), username)) ?? '0', 10);
    const clampedTime: number | null = startedAt > 0 ? Math.max(500, Math.min(Date.now() - startedAt, 86400_000)) : null;
    const clampedUndos = Math.max(0, Math.min(Number(undos) || 0, 9999));
    // Hints can only go up: the server's record of hints it handed out wins over a lower number from the device.
    const serverHints = parseInt((await redis.hGet(K.hints(key), username)) ?? '0', 10);
    const clampedHints = Math.max(serverHints, Math.min(Math.max(0, Number(hints) || 0), 999));
    const stars = starsFor(tilts, par!, clampedHints);

    const resData = { tilts, timeMs: clampedTime, stars, undos: clampedUndos, hints: clampedHints, shared: false };
    // hSetNX makes check-and-save one step, so a double-tapped final move cannot count twice.
    const fresh = await redis.hSetNX(K.res(key), username, JSON.stringify(resData));
    if (!fresh) {
      const ex = JSON.parse((await redis.hGet(K.res(key), username)) ?? '{}') as ResultData;
      const rank = ((await redis.zRank(K.lb(key), username)) ?? 0) + 1;
      const metaRaw = await redis.hGetAll(K.meta(key));
      const community = await withFirstAvatar(parseCommunityStats(metaRaw ?? {}));
      const histRaw = await redis.hGetAll(K.hist(key));
      return c.json<CompleteResponse>({
        status: 'ok', tilts: ex.tilts, timeMs: ex.timeMs, hints: ex.hints ?? 0, stars: ex.stars, newBest: false,
        rank, community, histogram: parseHistogram(histRaw ?? {}),
      });
    }


    await redis.hIncrBy(K.hist(key), String(tilts), 1);
    await redis.hIncrBy(K.meta(key), 'solvers', 1);
    // Hit par means you found the line yourself, so a hinted solve doesn't count.
    if (tilts <= par! && clampedHints === 0) await redis.hIncrBy(K.meta(key), 'parHitters', 1);
    await redis.hIncrBy(K.meta(key), 'marbles', puzzle.marbles.length);
    await redis.hSetNX(K.meta(key), 'first', username);
    await redis.zAdd(K.lb(key), { member: username, score: lbScore(tilts, clampedTime, clampedHints > 0) });

    const myAvatar = await ensureAvatar(username, snoovatar).catch(() => undefined);

    const userRaw = await redis.hGetAll(K.user(username));
    const userStats = parseUserStats(userRaw ?? {});

    await redis.hIncrBy(K.user(username), 'solved', 1);
    if (stars === 3) await redis.hIncrBy(K.user(username), 'threeStars', 1);

    let streakOut: { streak: number; maxStreak: number } | undefined;
    if (isDaily && isLive && dayN !== undefined && dayN > userStats.lastDay) {
      let newStreak: number;
      if (userStats.lastDay === dayN - 1) newStreak = userStats.streak + 1;
      else newStreak = 1;
      const newMax = Math.max(userStats.maxStreak, newStreak);
      streakOut = { streak: newStreak, maxStreak: newMax };
      await redis.hSet(K.user(username), {
        streak: String(newStreak),
        maxStreak: String(newMax),
        lastDay: String(dayN),
      });

      try {
        const streakEnabled = await settings.get('streakFlair');
        if (streakEnabled !== false) {
          await setStreakFlair(username, newStreak, userStats.architect);
        }
      } catch (err) {
        console.error('[tiltyarddaily] flair update error', err);
      }
    }

    const metaRaw = await redis.hGetAll(K.meta(key));
    const community = await withFirstAvatar(parseCommunityStats(metaRaw ?? {}));
    try {
      await realtime.send(`tiltyarddaily_${key}`, {
        u: username, tilts, stars, solvers: community.solvers, marbles: community.marbles,
        ...(myAvatar ? { avatar: myAvatar } : {}),
      });
    } catch { /* non-fatal */ }

    const rank = ((await redis.zRank(K.lb(key), username)) ?? 0) + 1;
    const histRaw = await redis.hGetAll(K.hist(key));
    console.log(`[tiltyarddaily] event: solve ${key} by ${username}: ${tilts} tilts (par ${par!}), ${stars} stars, hints ${clampedHints}, time ${clampedTime === null ? 'unverified' : `${Math.round(clampedTime / 1000)}s`}, rank ${rank}, streak ${streakOut ? streakOut.streak : 'unchanged'}, live push sent`);

    return c.json<CompleteResponse>({
      status: 'ok', tilts, timeMs: clampedTime, hints: clampedHints, stars, newBest: true,
      rank, ...(streakOut ?? {}), community, histogram: parseHistogram(histRaw ?? {}),
    });
  } catch (err) {
    console.error('[tiltyarddaily] /complete error', err);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to record result' }, 500);
  }
});

// --- POST /api/start --- records when this player first opened the board, so the server can time the solve.
router.post('/start', async (c) => {
  try {
    const { username } = context;
    const { key } = await c.req.json<{ key: string }>();
    if (username && typeof key === 'string' && /^[db][0-9a-z]+$/.test(key)) {
      await redis.hSetNX(K.start(key), username, String(Date.now())); // first open only; later opens keep the clock
    }
    return c.json({ status: 'ok' });
  } catch (err) {
    console.error('[tiltyarddaily] /start error', err);
    return c.json({ status: 'ok' });
  }
});

// --- POST /api/hint --- the server works out the hint, so every hint is recorded and cannot be undone by leaving.
router.post('/hint', async (c) => {
  try {
    const { username } = context;
    if (!username) return c.json<ErrorResponse>({ status: 'error', message: 'Log in to use hints' }, 401);
    const { key, moves } = await c.req.json<{ key: string; moves: string }>();
    if (typeof key !== 'string' || typeof moves !== 'string' || !/^[UDLR]{0,999}$/.test(moves)) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Invalid request' }, 400);
    }
    const code = key.startsWith('d')
      ? await redis.hGet(K.day(parseInt(key.slice(1), 10)), 'code')
      : key.startsWith('b') ? await redis.hGet(K.board(key.slice(1)), 'code') : undefined;
    if (!code) return c.json<ErrorResponse>({ status: 'error', message: 'Puzzle not found' }, 404);

    const puzzle = decodePuzzle(code);
    const at = replay(puzzle, moves);
    const dir = at.fell || at.won ? null : hintFrom(puzzle, at.state);
    let hints = parseInt((await redis.hGet(K.hints(key), username)) ?? '0', 10);
    if (dir) hints = await redis.hIncrBy(K.hints(key), username, 1); // a dead end gives no advice, so it costs nothing
    console.log(`[tiltyarddaily] event: hint ${key} for ${username}: ${dir ?? 'dead end, not counted'}, total ${hints}`);
    return c.json<HintResponse>({ status: 'ok', dir, hints });
  } catch (err) {
    console.error('[tiltyarddaily] /hint error', err);
    return c.json<ErrorResponse>({ status: 'error', message: 'Hint failed' }, 500);
  }
});

// --- GET /api/leaderboard ---
router.get('/leaderboard', async (c) => {
  try {
    const key = c.req.query('key') ?? '';
    if (!key) return c.json<ErrorResponse>({ status: 'error', message: 'Missing key' }, 400);

    const entries = await redis.zRange(K.lb(key), 0, 19, { by: 'rank' });
    const rows: LeaderboardRow[] = await Promise.all(
      entries.map(async (e, i) => {
        const avatar = await storedAvatar(e.member);
        return { rank: i + 1, username: e.member, ...decodeLbScore(e.score), ...(avatar ? { avatar } : {}) };
      }),
    );

    let me: LeaderboardResponse['me'];
    if (context.username) {
      const myRank = await redis.zRank(K.lb(key), context.username);
      if (myRank !== null && myRank !== undefined && myRank >= 20) {
        const score = await redis.zScore(K.lb(key), context.username);
        if (score !== null && score !== undefined) {
          const avatar = await storedAvatar(context.username);
          me = {
            rank: myRank + 1,
            username: context.username,
            ...decodeLbScore(score),
            ...(avatar ? { avatar } : {}),
          };
        }
      }
    }

    return c.json<LeaderboardResponse>({ status: 'ok', rows, ...(me !== undefined ? { me } : {}) });
  } catch (err) {
    console.error('[tiltyarddaily] /leaderboard error', err);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to load leaderboard' }, 500);
  }
});

// --- POST /api/share ---
router.post('/share', async (c) => {
  try {
    const { username, postId } = context;
    if (!username) return c.json<ErrorResponse>({ status: 'error', message: 'Log in to share' }, 401);

    const { key } = await c.req.json<{ key: string }>();
    if (!key) return c.json<ErrorResponse>({ status: 'error', message: 'Missing key' }, 400);

    const resRaw = await redis.hGet(K.res(key), username);
    if (!resRaw) return c.json<ErrorResponse>({ status: 'error', message: 'No result to share' }, 400);
    const res = JSON.parse(resRaw) as { tilts: number; stars: number; undos: number; hints: number; shared: boolean };
    if (res.shared) return c.json({ status: 'ok', alreadyShared: true });
    // One comment per player per puzzle, even if Share is tapped twice.
    if (!(await redis.hSetNX(K.shareLock(key), username, '1'))) return c.json({ status: 'ok', alreadyShared: true });
    const hintNote = res.hints > 0 ? ` · 💡 ${res.hints} hint${res.hints === 1 ? '' : 's'}` : '';
    let targetPostId: string | undefined;
    let threadHash = '';

    let text = '';
    if (key.startsWith('d')) {
      const n = parseInt(key.slice(1), 10);
      const dayRaw = await redis.hGetAll(K.day(n));
      const label = dayRaw?.['label'] ?? '';
      const par = parseInt(dayRaw?.['par'] ?? '0', 10);
      const d = dateForDay(n);
      const utcDay = d.getUTCDay();
      const weekdayIdx = utcDay === 0 ? 6 : utcDay - 1;
      const weekday = WEEKDAY_NAMES[weekdayIdx]!;
      const userRaw = await redis.hGetAll(K.user(username));
      const userStats = parseUserStats(userRaw ?? {});
      const streak = liveStreak(userStats, dayNumberFor(Date.now()));

      targetPostId = dayRaw?.['postId'];
      threadHash = K.day(n);
      const starLine = `${STAR_EMOJI[res.stars - 1]}  ${res.tilts} tilts (par ${par})${res.undos === 0 && res.hints === 0 ? ' · clean solve' : hintNote}`;
      const streakLine = streak >= 2 ? `🔥 ${streak}-day streak` : '';
      const code = dayRaw?.['code'] ?? '';
      const marbleLine = buildMarbleLine(code);
      text = [`Tiltyard Daily #${n + 1} · ${weekday} · ${label}`, starLine, streakLine, marbleLine]
        .filter(Boolean).join('\n\n');
    } else {
      const boardId = key.slice(1);
      const boardRaw = await redis.hGetAll(K.board(boardId));
      const par = parseInt(boardRaw?.['par'] ?? '0', 10);
      const title = boardRaw?.['title'] ?? 'Community Board';
      const author = boardRaw?.['author'] ?? '';
      targetPostId = boardRaw?.['postId'];
      threadHash = K.board(boardId);
      const starLine = `${STAR_EMOJI[res.stars - 1]}  ${res.tilts} tilts (par ${par})${hintNote}`;
      const marbleLine = buildMarbleLine(boardRaw?.['code'] ?? '');
      text = [`Board "${title}" by u/${author}`, starLine, marbleLine].filter(Boolean).join('\n\n');
    }

    // Comment on the puzzle's own post (the hub also plays today's board).
    const commentOn = (targetPostId || postId) as `t3_${string}` | undefined;
    if (!commentOn) {
      await redis.hDel(K.shareLock(key), [username]);
      return c.json<ErrorResponse>({ status: 'error', message: 'No post to comment on' }, 400);
    }
    // Score comments reply under the app's pinned scorecard thread, falling back to the post if it can't be made.
    const thread = targetPostId && threadHash ? await scoreThread(threadHash, targetPostId) : undefined;
    const replyTo = (thread ?? commentOn) as `t1_${string}` | `t3_${string}`;
    try {
      try {
        await reddit.submitComment({ id: replyTo, text, runAs: 'USER' });
        console.log(`[tiltyarddaily] event: share ${key} by ${username}: comment posted as the player`);
      } catch {
        await reddit.submitComment({ id: replyTo, text: `u/${username} solved it:\n\n${text}`, runAs: 'APP' });
        console.log(`[tiltyarddaily] event: share ${key} by ${username}: comment posted as the app (player posting not allowed yet)`);
      }
    } catch (err) {
      await redis.hDel(K.shareLock(key), [username]); // let the player retry
      throw err;
    }

    res.shared = true;
    await redis.hSet(K.res(key), { [username]: JSON.stringify(res) });

    return c.json({ status: 'ok' });
  } catch (err) {
    console.error('[tiltyarddaily] /share error', err);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to share' }, 500);
  }
});

// --- POST /api/board/publish ---
router.post('/board/publish', async (c) => {
  try {
    const { username } = context;
    if (!username) return c.json<ErrorResponse>({ status: 'error', message: 'Log in to publish' }, 401);

    const allowBoards = await settings.get('allowUserBoards');
    if (allowBoards === false) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Community boards are disabled' }, 403);
    }

    const rlKey = K.rl('publish', username);
    const rlCount = await redis.get(rlKey);
    if (rlCount && parseInt(rlCount, 10) >= 5) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Daily publish limit reached (5)' }, 429);
    }

    const body = await c.req.json<PublishRequest>();
    const { code, title, solution } = body;

    const trimTitle = title?.trim() ?? '';
    if (!trimTitle || trimTitle.length < 3 || trimTitle.length > 40) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Title must be 3–40 characters' }, 400);
    }
    if (/https?:\/\//i.test(trimTitle)) {
      return c.json<ErrorResponse>({ status: 'error', message: 'No URLs in title' }, 400);
    }

    let puzzle;
    try {
      puzzle = decodePuzzle(code);
    } catch {
      return c.json<ErrorResponse>({ status: 'error', message: 'Invalid board code' }, 400);
    }
    if (puzzle.w < 5 || puzzle.w > 8 || puzzle.h < 5 || puzzle.h > 8) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Board size must be 5–8' }, 400);
    }
    if (puzzle.marbles.length < 1 || puzzle.marbles.length > 6) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Need 1–6 marbles' }, 400);
    }
    const err = validatePuzzle(puzzle);
    if (err) return c.json<ErrorResponse>({ status: 'error', message: `Invalid board: ${err}` }, 400);

    if (typeof solution !== 'string' || !/^[UDLR]{1,999}$/.test(solution)) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Beat the board first to publish' }, 400);
    }
    const r = replay(puzzle, solution);
    if (!r.won) return c.json<ErrorResponse>({ status: 'error', message: 'Solution does not win — test play the board first' }, 400);
    const authorTilts = r.effective;

    let par = authorTilts;
    let solverPar: number | undefined;
    try {
      const { solve } = await import('../../shared/solver.ts');
      const sol = solve(puzzle, { maxDepth: 30, maxNodes: 250000 });
      if (sol) { solverPar = sol.par; par = sol.par; }
    } catch { /* use author tilts */ }

    if (par < 3) return c.json<ErrorResponse>({ status: 'error', message: 'Too easy – make them work for it (par must be ≥ 3)' }, 400);

    if ((await redis.incrBy(rlKey, 1)) === 1) await redis.expire(rlKey, 86400);

    await ensureAvatar(username, context.snoovatar).catch(() => undefined);

    const { boardId, postId } = await publishBoard({
      code, title: trimTitle, solution, authorTilts, author: username, par,
    });

    console.log(`[tiltyarddaily] event: publish board ${boardId} "${trimTitle}" by ${username}: par ${par}, post ${postId}`);
    let message: string | undefined;
    if (solverPar !== undefined && solverPar < authorTilts) {
      message = `Published · par ${solverPar} (the solver found a faster line than yours!)`;
    }

    return c.json<PublishResponse>({
      status: 'ok', boardId, postId, par,
      ...(solverPar !== undefined ? { solverPar } : {}),
      ...(message !== undefined ? { message } : {}),
    });
  } catch (err) {
    console.error('[tiltyarddaily] /board/publish error', err);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to publish board' }, 500);
  }
});

// --- POST /api/board/like ---
router.post('/board/like', async (c) => {
  try {
    const { username } = context;
    if (!username) return c.json<ErrorResponse>({ status: 'error', message: 'Log in to like' }, 401);

    const { id } = await c.req.json<{ id: string }>();
    if (!id) return c.json<ErrorResponse>({ status: 'error', message: 'Missing board id' }, 400);

    const author = await redis.hGet(K.board(id), 'author');
    if (author === undefined || author === null) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Board not found' }, 404);
    }
    if (author === username) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Cannot like your own board' }, 400);
    }

    const result = await likeBoard(id, username);
    console.log(`[tiltyarddaily] event: ${result.liked ? 'like' : 'unlike'} board ${id} by ${username}: ${result.likes} likes`);
    return c.json({ status: 'ok', ...result });
  } catch (err) {
    console.error('[tiltyarddaily] /board/like error', err);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to like' }, 500);
  }
});

// --- POST /api/subscribe --- joins the subreddit as the player, from the result card's Join button.
router.post('/subscribe', async (c) => {
  try {
    const { username } = context;
    if (!username) return c.json<ErrorResponse>({ status: 'error', message: 'Log in to join' }, 401);
    await reddit.subscribeToCurrentSubreddit();
    await redis.hSet(K.user(username), { joined: '1' });
    console.log(`[tiltyarddaily] event: join by ${username}: subscribed`);
    return c.json({ status: 'ok' });
  } catch (err) {
    console.error('[tiltyarddaily] /subscribe error', err);
    return c.json<ErrorResponse>({ status: 'error', message: "Couldn't join from here. Use Join at the top of the subreddit." }, 500);
  }
});

// --- GET /api/hub ---
router.get('/hub', async (c) => {
  try {
    const data = await getHubData(context.username ?? undefined);
    return c.json(data);
  } catch (err) {
    console.error('[tiltyarddaily] /hub error', err);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to load hub' }, 500);
  }
});

// --- POST /api/tutorial-done ---
router.post('/tutorial-done', async (c) => {
  try {
    if (context.username) {
      await redis.hSet(K.user(context.username), { tutorial: '1' });
    }
    console.log(`[tiltyarddaily] event: tutorial finished by ${context.username ?? 'logged-out'}`);
    return c.json({ status: 'ok' });
  } catch (err) {
    console.error('[tiltyarddaily] /tutorial-done error', err);
    return c.json({ status: 'ok' }); // non-fatal
  }
});

function parseHistogram(raw: Record<string, string>): Record<string, number> {
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, parseInt(v, 10)]));
}

function buildMarbleLine(code: string): string {
  if (!code) return '';
  try {
    const pz = decodePuzzle(code);
    const colourSet = new Set(pz.marbles.map(m => m.c));
    const emojis = [...colourSet].sort().map(c => MARBLE_EMOJI[c] ?? '').filter(Boolean);
    return emojis.length > 0 ? `${emojis.join('')} all home` : '';
  } catch {
    return '';
  }
}

export default router;
