import test from 'node:test';
import assert from 'node:assert/strict';
import { computePlace } from '../src/engine/races.js';

test('computePlace orders Sheru Bhai accurately against rivals', () => {
  assert.equal(computePlace(10.5, [9.2, 8.1, 7.0]), 1);
  assert.equal(computePlace(8.5, [9.2, 8.1, 7.0]), 2);
  assert.equal(computePlace(5.0, [9.2, 8.1, 7.0]), 4);
});
