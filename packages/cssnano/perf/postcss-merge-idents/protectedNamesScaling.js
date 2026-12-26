import { test } from 'node:test';
import { presetEntryPlugin } from '../../../../util/testHelpers.js';
import { assertLinearTime, timeOneRun } from '../merge/linearTiming.js';

const mergeIdents = presetEntryPlugin('mergeIdents');

// Enough values per name that searching each value for every name outweighs
// the rest of the run.
const VALUES_PER_NAME = 32;

/**
 * @param {number} count
 * @param {(index: number) => string} item
 * @return {string}
 */
const repeat = (count, item) =>
  Array.from({ length: count }, (_, i) => item(i)).join('');

test('custom properties that name no mergeable keyframes are scanned in linear time', () => {
  assertLinearTime(
    (size) =>
      timeOneRun(
        mergeIdents,
        `${repeat(size, (i) => `@keyframes k${i}{to{top:0}}.a${i}{animation-name:k${i}}`)}.b{${repeat(size * VALUES_PER_NAME, (i) => `--v${i}:x;`)}}`
      ),
    1000
  );
});
