import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import { dayNumberFor } from '../../shared/daily.ts';
import { ensureDaily } from '../core/days.ts';
import { recountParHitters } from '../core/boards.ts';
import { healthCheck } from '../core/native.ts';
import { K } from '../core/store.ts';
import { setPostFlairText } from '../core/native.ts';

const router = new Hono();

router.post('/post-daily', async (c) => {
  try {
    const n = dayNumberFor(Date.now());
    const day = await ensureDaily(n);
    if (!day?.postId) return c.json({ showToast: 'Failed to create daily post' });
    return c.json({ navigateTo: `https://www.reddit.com/${day.postId}` });
  } catch (err) {
    console.error('[tiltyarddaily] menu/post-daily error', err);
    return c.json({ showToast: 'Error posting daily board' });
  }
});

router.post('/post-hub', async (c) => {
  try {
    const existing = await redis.get(K.hubPostId);
    if (existing) {
      return c.json({ navigateTo: `https://www.reddit.com/${existing}` });
    }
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
    return c.json({ navigateTo: `https://www.reddit.com/${post.id}` });
  } catch (err) {
    console.error('[tiltyarddaily] menu/post-hub error', err);
    return c.json({ showToast: 'Error creating hub post' });
  }
});

router.post('/open-workshop', async (c) => {
  try {
    const hubPostId = await redis.get(K.hubPostId);
    if (hubPostId) {
      return c.json({ navigateTo: `https://www.reddit.com/${hubPostId}` });
    }
    const post = await reddit.submitCustomPost({
      subredditName: context.subredditName,
      title: 'Tiltyard Daily — the Yard: archive, Workshop & community boards',
      postData: { kind: 'hub' },
      textFallback: { text: 'Tiltyard Daily hub — browse the archive, build a board in the Workshop.' },
      styles: { backgroundColor: '#173528FF', backgroundColorDark: '#0F241BFF' },
    });
    await redis.set(K.hubPostId, post.id);
    await redis.set(K.post(post.id), JSON.stringify({ kind: 'hub' }));
        await setPostFlairText(post.id, 'The Yard');
    return c.json({ navigateTo: `https://www.reddit.com/${post.id}` });
  } catch (err) {
    console.error('[tiltyarddaily] menu/open-workshop error', err);
    return c.json({ showToast: 'Error opening Workshop' });
  }
});

router.post('/unfeature', async (c) => {
  try {
    const { postId } = context;
    if (!postId) return c.json({ showToast: 'No post context' });
    const stored = await redis.get(K.post(postId));
    if (!stored) return c.json({ showToast: 'Not a Tiltyard Daily board post' });
    const data = JSON.parse(stored) as { kind: string; boardId?: string };
    if (data.kind !== 'board' || !data.boardId) {
      return c.json({ showToast: 'Not a community board post' });
    }
    await redis.zAdd(K.boardsFeatured, { member: data.boardId, score: -1 });
    // If it is today's pick, take it off today's board too.
    const today = K.day(dayNumberFor(Date.now()));
    if ((await redis.hGet(today, 'pickBoardId')) === data.boardId) {
      await redis.hDel(today, ['pickBoardId', 'pickTitle', 'pickAuthor', 'pickPar', 'pickPostId']);
    }
    return c.json({ showToast: 'Removed from Community Pick' });
  } catch (err) {
    console.error('[tiltyarddaily] menu/unfeature error', err);
    return c.json({ showToast: 'Error removing board' });
  }
});

router.post('/health', async (c) => {
  try {
    const lines = await healthCheck(dayNumberFor(Date.now()), context.username ?? undefined);
    return c.json({ showToast: lines.join(' · ') });
  } catch (err) {
    console.error('[tiltyarddaily] menu/health error', err);
    return c.json({ showToast: `Health check failed: ${String(err).slice(0, 80)}` });
  }
});

router.post('/recount', async (c) => {
  try {
    return c.json({ showToast: `Recounted. ${await recountParHitters()}` });
  } catch (err) {
    console.error('[tiltyarddaily] menu/recount error', err);
    return c.json({ showToast: `Recount failed: ${String(err).slice(0, 80)}` });
  }
});

export default router;
