import { test } from 'node:test';
import { presetEntryPlugin } from '../../../../util/testHelpers.js';
import { assertLinearTime, timeOneRun } from '../merge/linearTiming.js';

const plugin = presetEntryPlugin('discardEmpty');

/**
 * One run over a statement naming a layer of `segments` segments, in
 * milliseconds.
 *
 * @param {number} segments
 * @return {number}
 */
function timeOnce(segments) {
  return timeOneRun(plugin, `@layer a${'.a'.repeat(segments - 1)};`);
}

test('discard-empty declares a layer name of n segments in linear time', () => {
  // Shorter than the advised 50 ms: larger inputs bring the ratio of a linear
  // pass close to the bound, while a quadratic pass already fails at this size.
  assertLinearTime(timeOnce, 20000);
});
