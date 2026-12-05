import { it } from 'node:test';
import assert from 'node:assert/strict';
import { lbScore, decodeLbScore } from './store.ts';

it('ranks every unhinted solve above any hinted one, and decodes both', () => {
  assert.ok(lbScore(30, 999_000) < lbScore(3, 1_000, true));
  assert.ok(lbScore(5, 2_000) < lbScore(6, 1_000));
  assert.deepEqual(decodeLbScore(lbScore(7, 12_340, true)), { tilts: 7, timeMs: 12_340, hinted: true });
  assert.deepEqual(decodeLbScore(lbScore(7, 12_340)), { tilts: 7, timeMs: 12_340, hinted: false });
});
