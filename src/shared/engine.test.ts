import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  tilt, initialState, replay, encodePuzzle, decodePuzzle, validatePuzzle,
  type Puzzle,
} from './engine.ts';
import { solve } from './solver.ts';
import { generate } from './generator.ts';
import { specForDay, seedForDay, dayNumberFor, starsFor, EPOCH_UTC } from './daily.ts';

// Helper to build a simple puzzle
function pz(w: number, h: number, cells: string, marbles: Array<[number, number]>): Puzzle {
  return { w, h, cells, marbles: marbles.map(([c, p], id) => ({ id, c, p })) };
}

describe('engine', () => {
  it('marble rolls until wall', () => {
    // 3x3: marble at (0,0), roll right → stops at (0,2). Hole at bottom-right (unreachable by rolling right)
    const puzzle = pz(3, 3, '........a', [[0, 0]]);
    const state = initialState(puzzle);
    const result = tilt(puzzle, state, 'R');
    assert.equal(result.moves[0]!.to, 2);
    assert.equal(result.moves[0]!.outcome, 'stop');
    assert.equal(result.changed, true);
  });

  it('marbles stack behind each other', () => {
    // 4x1: two marbles at 0 and 1, roll right → stack at 3 and 2
    const p2 = pz(4, 1, 'aa..', [[0, 2], [0, 3]]);
    const state = initialState(p2);
    const result = tilt(p2, state, 'L');
    // Both should stack at left side positions 0 and 1
    const positions = result.moves.map(m => m.to).sort();
    assert.deepEqual(positions, [0, 1]);
  });

  it('marble sinks into matching hole', () => {
    const puzzle = pz(3, 3, 'a........', [[0, 8]]);
    const state = initialState(puzzle);
    const result1 = tilt(puzzle, state, 'U');
    const result2 = tilt(puzzle, result1.state, 'L');
    assert.equal(result2.moves[0]!.outcome, 'sink');
    assert.equal(result2.won, true);
  });

  it('filled hole is passable', () => {
    // 5x1: hole at 0, marble1 sinks into it, marble2 behind it should still work
    const puzzle = pz(5, 1, 'ab...', [[0, 2], [1, 3]]);
    const state = initialState(puzzle);
    // Tilt left: colour-0 marble (at 2) → hole at 0 (sinks), colour-1 marble (at 3) → hole at 1 (sinks, since filled hole at 0 is passable)
    const result = tilt(puzzle, state, 'L');
    assert.equal(result.state.marbles.length, 0);
    assert.equal(result.won, true);
  });

  it('marble falls into pit', () => {
    const puzzle = pz(3, 1, 'x.a', [[0, 2]]);
    const state = initialState(puzzle);
    const result = tilt(puzzle, state, 'L');
    assert.equal(result.moves[0]!.outcome, 'fall');
    assert.equal(result.fell, true);
    assert.equal(result.won, false);
  });

  it('encode/decode round-trip', () => {
    const puzzle = pz(5, 5, '.........a...............',  [[0, 20]]);
    const code = encodePuzzle(puzzle);
    assert.equal(code, '5x5|.........a...............|0:20');
    const decoded = decodePuzzle(code);
    assert.equal(decoded.w, 5);
    assert.equal(decoded.h, 5);
    assert.equal(decoded.marbles[0]!.p, 20);
  });

  it('validatePuzzle catches hole-mismatch', () => {
    const p = pz(3, 3, 'ab.......', [[0, 5]]); // 1 marble colour-0, 1 hole colour-0, 1 hole colour-1 but 0 marbles
    assert.equal(validatePuzzle(p), 'hole-mismatch');
  });

  it('validatePuzzle rejects a marble starting on a hole', () => {
    assert.equal(validatePuzzle(pz(3, 3, 'a........', [[0, 0]])), 'marble-on-blocked-cell');
  });

  it('solver finds optimal solution', () => {
    const puzzle = decodePuzzle('5x5|.........a...............|0:20');
    const result = solve(puzzle);
    assert.ok(result !== null);
    assert.equal(result.par, 2);
    // Verify with replay
    const r = replay(puzzle, result.path.join(''));
    assert.equal(r.won, true);
    assert.equal(r.effective, 2);
  });

  it('generator produces valid boards in par window for all weekdays', () => {
    for (let weekday = 0; weekday < 7; weekday++) {
      const spec = specForDay(weekday);
      const seed = seedForDay(weekday);
      const result = generate(spec, seed, 500);
      assert.ok(result !== null, `weekday ${weekday} should produce a board`);
      assert.ok(result.par >= spec.parMin && result.par <= spec.parMax,
        `weekday ${weekday} par ${result.par} not in [${spec.parMin},${spec.parMax}]`);
      // Verify the solution
      const { puzzle } = result;
      const r = replay(puzzle, result.path);
      assert.equal(r.won, true, `weekday ${weekday} solution should win`);
    }
  });

  it('daily helpers are consistent', () => {
    const epoch = EPOCH_UTC;
    assert.equal(dayNumberFor(epoch), 0);
    assert.equal(dayNumberFor(epoch + 86400_000), 1);
    assert.equal(starsFor(5, 5), 3);
    assert.equal(starsFor(7, 5), 2);
    assert.equal(starsFor(10, 5), 1);
  });
});
