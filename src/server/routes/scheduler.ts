import { Hono } from 'hono';
import { dayNumberFor } from '../../shared/daily.ts';
import { ensureDaily } from '../core/days.ts';
import { postDailyRecap } from '../core/native.ts';

const router = new Hono();

router.post('/daily-rollover', async (c) => {
  try {
    const n = dayNumberFor(Date.now());
    const today = await ensureDaily(n);
    const recap = await postDailyRecap(n - 1, today?.postId); // pins yesterday's final results once yesterday is over
    console.log(`[tiltyarddaily] scheduler ran: day #${n + 1} post ${today?.postId ?? 'missing'}, recap of #${n}: ${recap}`);
    return c.json({ status: 'ok', day: n });
  } catch (err) {
    console.error('[tiltyarddaily] daily-rollover error', err);
    return c.json({ status: 'ok' }); // always 200 so scheduler doesn't back off
  }
});

export default router;
