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
