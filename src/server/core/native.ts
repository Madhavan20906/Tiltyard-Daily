import { context, redis, reddit } from '@devvit/web/server';
import { K, decodeLbScore, parseCommunityStats } from './store.ts';
import { recapText } from './recap.ts';

// One colour per difficulty, light to dark through the week, so the feed reads the ramp at a glance.
const DIFFICULTY_FLAIR: Record<string, string> = {
  Gentle: '#4F8A5B', Easy: '#3F7F86', Steady: '#4C6A9A', Tricky: '#7A5A9E',
  Sly: '#A0563F', Devious: '#8E3B2E', Gauntlet: '#2B1A12',
};

/** Post flair shows the day's difficulty ("Gauntlet") or the post type; skipped quietly if the sub refuses it. */
export async function setPostFlairText(postId: string, text: string, backgroundColor = '#173528'): Promise<string | null> {
  try {
    await reddit.setPostFlair({
      subredditName: context.subredditName,
      postId: postId as `t3_${string}`,
      text,
      backgroundColor,
      textColor: 'light',
    });
    console.log(`[tiltyarddaily] post flair set: ${postId} = ${text}`);
    return null;
  } catch (err) {
    console.error('[tiltyarddaily] post flair error', postId, err);
    return String(err).slice(0, 120);
  }
}

export const difficultyFlairColour = (label: string): string => DIFFICULTY_FLAIR[label] ?? '#173528';

/** Pins a results comment on day n's post once that day is over. Runs once per day (guarded by a flag). */
export async function postDailyRecap(n: number, nextPostId?: string): Promise<string> {
  if (n < 0) return 'no earlier day';
  try {
    const day = await redis.hGetAll(K.day(n));
    if (!day?.['postId']) return `no post stored for #${n + 1}`;
    if (!(await redis.hSetNX(K.day(n), 'recapAt', String(Date.now())))) return 'already posted';
    const key = `d${n}`;
    const community = parseCommunityStats((await redis.hGetAll(K.meta(key))) ?? {});
    const histRaw = (await redis.hGetAll(K.hist(key))) ?? {};
    const histogram = Object.fromEntries(Object.entries(histRaw).map(([k, v]) => [k, parseInt(v, 10)]));
    const top = (await redis.zRange(K.lb(key), 0, 2, { by: 'rank' }))
      .map(e => ({ username: e.member, ...decodeLbScore(e.score) }));
    const text = recapText({
      n, par: parseInt(day['par'] ?? '0', 10), solvers: community.solvers, parHitters: community.parHitters,
      top, histogram, ...(nextPostId ? { nextPostId } : {}),
    });
    try {
      const comment = await reddit.submitComment({ id: day['postId'] as `t3_${string}`, text, runAs: 'APP' });
      await comment.distinguish(true); // pinned to the top of the thread
      await redis.hSet(K.day(n), { recapCommentId: comment.id });
      console.log(`[tiltyarddaily] recap posted for #${n + 1}: ${comment.id}`);
      return 'posted';
    } catch (err) {
      await redis.hDel(K.day(n), ['recapAt']); // let the hourly run retry
      throw err;
    }
  } catch (err) {
    console.error('[tiltyarddaily] recap error', err);
    return `failed: ${String(err).slice(0, 120)}`;
  }
}

/** Mod health check: re-applies and reads back post flair, makes sure yesterday's results comment is pinned,
 *  and checks the avatar lookup. Every line is also logged, so it can be read with `devvit logs`. */
export async function healthCheck(today: number, username: string | undefined): Promise<string[]> {
  const out: string[] = [];
  const say = (line: string) => { out.push(line); console.log(`[tiltyarddaily] health: ${line}`); };

  for (const n of [today, today - 1]) {
    const day = await redis.hGetAll(K.day(n));
    if (!day?.['postId']) { say(`#${n + 1}: no post`); continue; }
    const err = await setPostFlairText(day['postId'], day['label'] ?? '', difficultyFlairColour(day['label'] ?? ''));
    let readBack = '';
    try { readBack = (await reddit.getPostById(day['postId'] as `t3_${string}`)).flair?.text ?? ''; } catch { readBack = '?'; }
    say(`#${n + 1} flair: ${readBack ? `"${readBack}" OK` : `MISSING${err ? ` (${err})` : ''}`}`);
  }
  const hub = await redis.get(K.hubPostId);
  if (hub) {
    const err = await setPostFlairText(hub, 'The Yard');
    let readBack = '';
    try { readBack = (await reddit.getPostById(hub as `t3_${string}`)).flair?.text ?? ''; } catch { readBack = '?'; }
    say(`hub flair: ${readBack ? `"${readBack}" OK` : `MISSING${err ? ` (${err})` : ''}`}`);
  }

  const y = today - 1;
  const yDay = await redis.hGetAll(K.day(y));
  if (yDay?.['postId']) {
    const status = await postDailyRecap(y, (await redis.hGet(K.day(today), 'postId')) ?? undefined);
    let pinned = false;
    try {
      const comments = await reddit.getComments({ postId: yDay['postId'] as `t3_${string}`, limit: 50, pageSize: 50 }).all();
      pinned = comments.some(c => c.stickied && c.body.includes('final results'));
    } catch { /* reported below */ }
    say(`#${y + 1} results comment: ${pinned ? 'pinned OK' : `NOT FOUND (${status})`}`);
  }

  if (username) {
    let url: string | undefined;
    try { url = await reddit.getSnoovatarUrl(username); } catch { url = undefined; }
    say(`your snoovatar: ${url ? 'found OK' : 'Reddit returned none'}`);
  }
  return out;
}
