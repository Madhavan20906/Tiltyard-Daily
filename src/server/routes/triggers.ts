import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import { dayNumberFor } from '../../shared/daily.ts';
import { ensureDaily } from '../core/days.ts';
import { K } from '../core/store.ts';

const router = new Hono();

router.post('/on-app-install', async (c) => {
  try {
    const existing = await redis.get(K.hubPostId);
    if (!existing) {
      try {
        const post = await reddit.submitCustomPost({
          subredditName: context.subredditName,
          title: 'Tiltyard — the Yard: archive, Workshop & community boards',
          postData: { kind: 'hub' },
          textFallback: { text: 'Tiltyard hub — browse the archive, build a board in the Workshop, and discover community creations.' },
          styles: { backgroundColor: '#173528FF', backgroundColorDark: '#0F241BFF' },
        });
        await redis.set(K.hubPostId, post.id);
        await redis.set(K.post(post.id), JSON.stringify({ kind: 'hub' }));
      } catch (err) {
        console.error('[tiltyard] install: hub post error', err);
      }
    }
    await ensureDaily(dayNumberFor(Date.now()));
    return c.json({ success: true });
  } catch (err) {
    console.error('[tiltyard] on-app-install error', err);
    return c.json({ success: false });
  }
});

// Rebuilds "hit par" counts from stored results, so counts made before hinted solves were excluded get corrected.
async function recountParHitters(): Promise<void> {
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
  for (const { key, par } of keys) {
    const results = Object.values((await redis.hGetAll(K.res(key))) ?? {});
    if (results.length === 0) continue;
    const hitters = results.filter(raw => {
      const r = JSON.parse(raw) as { tilts: number; hints?: number };
      return r.tilts <= par && !r.hints;
    }).length;
    await redis.hSet(K.meta(key), { parHitters: String(hitters) });
  }
}

router.post('/on-app-upgrade', async (c) => {
  try {
    try { await recountParHitters(); } catch (err) { console.error('[tiltyard] parHitters recount error', err); }
    await ensureDaily(dayNumberFor(Date.now()));
    return c.json({ success: true });
  } catch (err) {
    console.error('[tiltyard] on-app-upgrade error', err);
    return c.json({ success: false });
  }
});

export default router;
