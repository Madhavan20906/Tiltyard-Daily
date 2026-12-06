import { context, redis, reddit, settings } from '@devvit/web/server';
import { generate } from '../../shared/generator.ts';
import { specForDay, seedForDay, labelForDay, WEEKDAY_NAMES, dateForDay } from '../../shared/daily.ts';
import { K, liveStreak, parseUserStats } from './store.ts';
import { setStreakFlair } from './flair.ts';
import { setPostFlairText, difficultyFlairColour } from './native.ts';

export type DayData = {
  n: number;
  code: string;
  par: number;
  solution: string;
  label: string;
  postId: string;
  createdAt: number;
  pickBoardId: string | undefined;
  pickTitle: string | undefined;
  pickAuthor: string | undefined;
  pickPar: number | undefined;
  pickPostId: string | undefined;
};

export async function ensureDaily(n: number): Promise<DayData | null> {
  let locked = await redis.hSetNX(K.day(n), 'createdAt', String(Date.now()));
  if (!locked) {
    const raw = await redis.hGetAll(K.day(n));
    if (raw?.['code']) return parseDayData(n, raw);
    // A run that died mid-generation (timeout, crash) leaves a lock with no board; take it over after 2 minutes.
    // shortcut: two callers hitting the same stale lock in the same instant could both post; the hourly cadence makes that unlikely.
    if (Date.now() - parseInt(raw?.['createdAt'] ?? '0', 10) < 120_000) return null;
    await redis.hSet(K.day(n), { createdAt: String(Date.now()) });
    locked = 1;
  }

  try {
    const spec = specForDay(n);
    const seed = seedForDay(n);
    const gen = generate(spec, seed, 2000);
    if (!gen) {
      console.error('[tiltyarddaily] generate failed for day', n);
      await redis.hDel(K.day(n), ['createdAt']); // release the lock so the hourly safety run retries
      return null;
    }

    const d = dateForDay(n);
    const utcDay = d.getUTCDay();
    const weekdayIdx = utcDay === 0 ? 6 : utcDay - 1;
    const weekday = WEEKDAY_NAMES[weekdayIdx]!;
    const label = labelForDay(n);

    let pickBoardId: string | undefined;
    let pickTitle: string | undefined;
    let pickAuthor: string | undefined;
    let pickPar: number | undefined;
    let pickPostId: string | undefined;

    try {
      const cutoff = Date.now() - 72 * 3600_000;
      const recent = await redis.zRange(K.boardsNew, cutoff, Date.now(), { by: 'score' });
      if (recent.length > 0) {
        const likes = await Promise.all(
          recent.map(r => redis.zScore(K.boardsLikes, r.member)),
        );
        const candidates: Array<{ id: string; likes: number }> = [];
        for (let i = 0; i < recent.length; i++) {
          const id = recent[i]!.member;
          const likeCount = likes[i] ?? 0;
          if (likeCount < 1) continue;
          const featScore = await redis.zScore(K.boardsFeatured, id);
          if (featScore !== null) continue;
          candidates.push({ id, likes: likeCount });
        }
        if (candidates.length > 0) {
          candidates.sort((a, b) => b.likes - a.likes);
          const pick = candidates[0]!;
          pickBoardId = pick.id;
          const boardRaw = await redis.hGetAll(K.board(pick.id));
          if (boardRaw) {
            pickTitle = boardRaw['title'];
            pickAuthor = boardRaw['author'];
            pickPar = boardRaw['par'] ? parseInt(boardRaw['par'], 10) : undefined;
            pickPostId = boardRaw['postId'];
          }
        }
      }
    } catch (err) {
      console.error('[tiltyarddaily] community pick error', err);
    }

    let postId = '';
    try {
      const title = `Tiltyard Daily #${n + 1} · ${weekday} · ${label}`;
      const post = await reddit.submitCustomPost({
        subredditName: context.subredditName,
        title,
        postData: { kind: 'daily', day: n },
        textFallback: { text: `Tiltyard Daily #${n + 1} — today's tilt-maze. Open on new Reddit or the app to play.` },
        styles: { backgroundColor: '#173528FF', backgroundColorDark: '#0F241BFF' },
      });
      postId = post.id;
    } catch (err) {
      console.error('[tiltyarddaily] post submit error', err);
      await redis.hDel(K.day(n), ['createdAt']); // release the lock so the hourly safety run retries
      return null;
    }

    const fields: Record<string, string> = {
      code: gen.code,
      par: String(gen.par),
      solution: gen.path,
      label,
      postId,
      createdAt: String(Date.now()),
    };
    if (pickBoardId) {
      fields['pickBoardId'] = pickBoardId;
      fields['pickTitle'] = pickTitle ?? '';
      fields['pickAuthor'] = pickAuthor ?? '';
      fields['pickPar'] = String(pickPar ?? 0);
      fields['pickPostId'] = pickPostId ?? '';
    }
    await redis.hSet(K.day(n), fields);
    await redis.zAdd(K.days, { member: String(n), score: n });
    await redis.set(K.today, String(n));
    await redis.set(K.post(postId), JSON.stringify({ kind: 'daily', day: n }));
    await setPostFlairText(postId, label, difficultyFlairColour(label));

    // Mark the pick only once the daily that shows it exists, so a failed post doesn't burn the board's one feature.
    if (pickBoardId) {
      try {
        await redis.zAdd(K.boardsFeatured, { member: pickBoardId, score: n });
        if (pickAuthor) {
          await redis.hSet(K.user(pickAuthor), { architect: '1' });
          const stats = parseUserStats((await redis.hGetAll(K.user(pickAuthor))) ?? {});
          if ((await settings.get('streakFlair')) !== false) await setStreakFlair(pickAuthor, liveStreak(stats, n), true);
        }
      } catch (err) {
        console.error('[tiltyarddaily] community pick mark error', err);
      }
    }

    try {
      const stickyEnabled = await settings.get('stickyDaily');
      if (stickyEnabled !== false) {
        const post = await reddit.getPostById(postId as `t3_${string}`);
        await post.sticky(1);
        const yesterdayRaw = await redis.hGet(K.day(n - 1), 'postId');
        if (yesterdayRaw) {
          try {
            const yPost = await reddit.getPostById(yesterdayRaw as `t3_${string}`);
            await yPost.unsticky();
          } catch { /* yesterday may not exist */ }
        }
      }
    } catch (err) {
      console.error('[tiltyarddaily] sticky error', err);
    }

    return {
      n, code: gen.code, par: gen.par, solution: gen.path, label, postId,
      createdAt: Date.now(), pickBoardId, pickTitle, pickAuthor, pickPar, pickPostId,
    };
  } catch (err) {
    console.error('[tiltyarddaily] ensureDaily error', err);
    await redis.hDel(K.day(n), ['createdAt']);
    return null;
  }
}

function parseDayData(n: number, raw: Record<string, string>): DayData {
  return {
    n,
    code: raw['code'] ?? '',
    par: parseInt(raw['par'] ?? '0', 10),
    solution: raw['solution'] ?? '',
    label: raw['label'] ?? '',
    postId: raw['postId'] ?? '',
    createdAt: parseInt(raw['createdAt'] ?? '0', 10),
    pickBoardId: raw['pickBoardId'] || undefined,
    pickTitle: raw['pickTitle'] || undefined,
    pickAuthor: raw['pickAuthor'] || undefined,
    pickPar: raw['pickPar'] ? parseInt(raw['pickPar'], 10) : undefined,
    pickPostId: raw['pickPostId'] || undefined,
  };
}
