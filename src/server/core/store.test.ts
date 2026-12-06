import { it } from 'node:test';
import assert from 'node:assert/strict';
import { lbScore, decodeLbScore } from './store.ts';

it('ranks every unhinted solve above any hinted one, and decodes both', () => {
  assert.ok(lbScore(30, 999_000) < lbScore(3, 1_000, true));
  assert.ok(lbScore(5, 2_000) < lbScore(6, 1_000));
  assert.deepEqual(decodeLbScore(lbScore(7, 12_340, true)), { tilts: 7, timeMs: 12_340, hinted: true });
  assert.deepEqual(decodeLbScore(lbScore(7, 12_340)), { tilts: 7, timeMs: 12_340, hinted: false });
});

it('orders hint-free first, then fewer tilts, then faster time, at the largest allowed values too', () => {
  const worstHintFree = lbScore(999, 86_400_000);
  const bestHinted = lbScore(1, 500, true);
  assert.ok(worstHintFree < bestHinted);
  assert.ok(lbScore(9, 86_400_000) < lbScore(10, 500)); // tilts beat time
  assert.ok(lbScore(10, 30_000) < lbScore(10, 30_010)); // 10 ms resolution
});

it('an unverified time never beats a verified one with the same tilts', () => {
  assert.ok(lbScore(8, 86_400_000) < lbScore(8, null));
  assert.ok(lbScore(8, null) < lbScore(9, 500));
  assert.deepEqual(decodeLbScore(lbScore(8, null)), { tilts: 8, timeMs: null, hinted: false });
  assert.deepEqual(decodeLbScore(lbScore(8, null, true)), { tilts: 8, timeMs: null, hinted: true });
});
