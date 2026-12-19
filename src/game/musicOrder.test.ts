import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createShuffledOrder,
  resolveInitialOrderPos,
  stepShuffledOrder,
} from './musicOrder';

test('createShuffledOrder produces a valid permutation of all indices', () => {
  const order = createShuffledOrder(5, () => 0.37);
  assert.equal(order.length, 5);
  assert.deepEqual([...order].sort((a, b) => a - b), [0, 1, 2, 3, 4]);
});

test('createShuffledOrder avoids repeating previous track when avoidFirst is provided', () => {
  // Constant RNG that would normally keep element 0 at start after swaps
  const seq = [0.99, 0.99, 0.99, 0.99, 0.0];
  let idx = 0;
  const order = createShuffledOrder(5, () => seq[idx++ % seq.length], 0);
  assert.notEqual(order[0], 0);
  assert.deepEqual([...order].sort((a, b) => a - b), [0, 1, 2, 3, 4]);
});

test('resolveInitialOrderPos selects first available track in shuffled order', () => {
  const order = [3, 1, 4, 0, 2];
  const available = new Set([1, 2]);
  const pos = resolveInitialOrderPos(order, (i) => available.has(i));
  assert.equal(pos, 1);
  assert.equal(order[pos], 1);
});

test('stepShuffledOrder skips unavailable tracks forward and backward', () => {
  const order = [3, 1, 4, 0, 2];
  const available = new Set([3, 4, 2]);
  const fwd = stepShuffledOrder(order, 0, 1, true, (i) => available.has(i), false);
  assert.equal(fwd.orderPos, 2);
  assert.equal(fwd.trackIndex, 4);

  const bwd = stepShuffledOrder(order, 2, -1, true, (i) => available.has(i), false);
  assert.equal(bwd.orderPos, 0);
  assert.equal(bwd.trackIndex, 3);
});

test('stepShuffledOrder reshuffles without immediate repeat when wrapping on auto-advance', () => {
  const order = [2, 0, 4, 1, 3];
  const available = new Set([0, 1, 2, 3, 4]);
  const res = stepShuffledOrder(order, 4, 1, true, (i) => available.has(i), true, () => 0.42);
  assert.equal(res.order.length, 5);
  assert.notEqual(res.trackIndex, 3);
});
