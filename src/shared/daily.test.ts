import { it } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from './generator.ts';
import { specForDay, seedForDay } from './daily.ts';
import { decodePuzzle, replay } from './engine.ts';
import { solve } from './solver.ts';

// One full Mon→Sun week: every daily is solvable, its stored line wins, and par is the true optimum in range.
it('every daily board in a week is fair', () => {
  for (let n = 7; n < 14; n++) {
    const spec = specForDay(n);
    const g = generate(spec, seedForDay(n), 2000);
    assert.ok(g, `day ${n} generated`);
    const pz = decodePuzzle(g.code);
    const r = replay(pz, g.path);
    assert.ok(r.won && r.effective === g.par, `day ${n} stored solution wins at par`);
    assert.equal(solve(pz, { maxDepth: 30, maxNodes: 2_000_000 })?.par, g.par, `day ${n} par is optimal`);
    assert.ok(g.par >= spec.parMin && g.par <= spec.parMax, `day ${n} par within weekday range`);
  }
});

it('caps hinted solves at 2 stars, whatever the tilts', async () => {
  const { starsFor } = await import('./daily.ts');
  assert.equal(starsFor(10, 10), 3);
  assert.equal(starsFor(10, 10, 10), 2); // at par, but with hints
  assert.equal(starsFor(8, 10, 1), 2);  // under par, but with a hint
  assert.equal(starsFor(12, 10, 3), 2);
  assert.equal(starsFor(13, 10), 1);
  assert.equal(starsFor(13, 10, 2), 1);
});
