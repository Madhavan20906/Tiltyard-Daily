import { Hono } from 'hono';
import { dayNumberFor } from '../../shared/daily.ts';
import { ensureDaily } from '../core/days.ts';

const router = new Hono();

router.post('/daily-rollover', async (c) => {
  try {
    const n = dayNumberFor(Date.now());
    await ensureDaily(n);
    return c.json({ status: 'ok', day: n });
  } catch (err) {
    console.error('[tiltyarddaily] daily-rollover error', err);
    return c.json({ status: 'ok' }); // always 200 so scheduler doesn't back off
  }
});

export default router;
