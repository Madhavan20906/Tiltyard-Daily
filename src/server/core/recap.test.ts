import { it } from 'node:test';
import assert from 'node:assert/strict';
import { recapText } from './recap.ts';

it('recap lists medals in rank order, marks hints and unverified time, and links today', () => {
  const text = recapText({
    n: 5, par: 10, solvers: 3, parHitters: 1,
    top: [
      { username: 'a', tilts: 10, timeMs: 72_000, hinted: false },
      { username: 'b', tilts: 12, timeMs: null, hinted: false },
      { username: 'c', tilts: 9, timeMs: 30_000, hinted: true },
    ],
    histogram: { '10': 1, '12': 1, '9': 1 }, nextPostId: 't3_abc',
  });
  assert.match(text, /Tiltyard Daily #6 — final results/);
  assert.ok(!/[^\n]\n[^\n]/.test(text), 'every line is its own paragraph on Reddit');
  assert.match(text, /3 players solved it · 33% hit par 10 without hints/);
  assert.match(text, /Most common score: 9 tilts/); // ties go to the lower score
  assert.ok(text.indexOf('🥇 u/a') < text.indexOf('🥈 u/b') && text.indexOf('🥈 u/b') < text.indexOf('🥉 u/c'));
  assert.match(text, /u\/b — 12 tilts · time unverified/);
  assert.match(text, /u\/c — 9 tilts · 30s · 💡 hinted/);
  assert.match(text, /reddit\.com\/comments\/abc\//);
});

it('recap with no solvers says so and uses singular for one player', () => {
  assert.match(recapText({ n: 0, par: 4, solvers: 0, parHitters: 0, top: [], histogram: {} }), /Nobody sank every marble/);
  assert.match(recapText({ n: 0, par: 4, solvers: 1, parHitters: 1, top: [{ username: 'z', tilts: 4, timeMs: 5000, hinted: false }], histogram: { '4': 1 } }), /1 player solved it · 100% hit par/);
});
