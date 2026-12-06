import { context, redis, reddit } from '@devvit/web/server';
import { K, decodeLbScore, parseCommunityStats } from './store.ts';
import { recapText } from './recap.ts';

// One colour per difficulty, light to dark through the week, so the feed reads the ramp at a glance.
const DIFFICULTY_FLAIR: Record<string, string> = {
  Gentle: '#4F8A5B', Easy: '#3F7F86', Steady: '#4C6A9A', Tricky: '#7A5A9E',
  Sly: '#A0563F', Devious: '#8E3B2E', Gauntlet: '#2B1A12',
};

/** Post flair shows the day's difficulty ("Gauntlet") or the post type; skipped quietly if the sub refuses it. */
export async function setPostFlairText(postId: string, text: string, backgroundColor = '#173528'): Promise<void> {
  try {
    await reddit.setPostFlair({
      subredditName: context.subredditName,
      postId: postId as `t3_${string}`,
      text,
      backgroundColor,
      textColor: 'light',
    });
  } catch (err) {
    console.error('[tiltyarddaily] post flair error', err);
  }
}

export const difficultyFlairColour = (label: string): string => DIFFICULTY_FLAIR[label] ?? '#173528';

/** Pins a results comment on day n's post once that day is over. Runs once per day (guarded by a flag). */
export async function postDailyRecap(n: number, nextPostId?: string): Promise<void> {
  if (n < 0) return;
  try {
    const day = await redis.hGetAll(K.day(n));
    if (!day?.['postId']) return;
    if (!(await redis.hSetNX(K.day(n), 'recapAt', String(Date.now())))) return;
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
    } catch (err) {
      await redis.hDel(K.day(n), ['recapAt']); // let the hourly run retry
      throw err;
    }
  } catch (err) {
    console.error('[tiltyarddaily] recap error', err);
  }
}
