import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import { dayNumberFor } from '../../shared/daily.ts';
import { ensureDaily } from '../core/days.ts';
import { K } from '../core/store.ts';
import { setPostFlairText } from '../core/native.ts';

const router = new Hono();

router.post('/on-app-install', async (c) => {
  try {
    const existing = await redis.get(K.hubPostId);
    if (!existing) {
      try {
        const post = await reddit.submitCustomPost({
          subredditName: context.subredditName,
          title: 'Tiltyard Daily — the Yard: archive, Workshop & community boards',
          postData: { kind: 'hub' },
          textFallback: { text: 'Tiltyard Daily hub — browse the archive, build a board in the Workshop, and discover community creations.' },
          styles: { backgroundColor: '#173528FF', backgroundColorDark: '#0F241BFF' },
        });
        await redis.set(K.hubPostId, post.id);
        await redis.set(K.post(post.id), JSON.stringify({ kind: 'hub' }));
        await setPostFlairText(post.id, 'The Yard');
      } catch (err) {
        console.error('[tiltyarddaily] install: hub post error', err);
      }
    }
    await ensureDaily(dayNumberFor(Date.now()));
    return c.json({ success: true });
  } catch (err) {
    console.error('[tiltyarddaily] on-app-install error', err);
    return c.json({ success: false });
  }
});

router.post('/on-app-upgrade', async (c) => {
  try {
    await ensureDaily(dayNumberFor(Date.now()));
    return c.json({ success: true });
  } catch (err) {
    console.error('[tiltyarddaily] on-app-upgrade error', err);
    return c.json({ success: false });
  }
});

export default router;
