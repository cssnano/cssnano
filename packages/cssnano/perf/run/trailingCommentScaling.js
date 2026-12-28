// The build moves the comments at the end of kept text into its value, which
// reads each comment a fixed number of times.
import { test } from 'node:test';
import postcss from 'postcss';
import { buildRecords } from '../../src/ir/tree/buildRecords.js';
import { createRunContext } from '../../src/run/runContext.js';
import { assertLinearTime } from '../merge/linearTiming.js';

/**
 * @param {string} css
 * @returns {number} one build of the records in milliseconds, parsing excluded
 */
function timeBuild(css) {
  const root = postcss.parse(css);
  const context = createRunContext();
  const start = performance.now();
  buildRecords(root, context);
  return performance.now() - start;
}

test('many comments at the end of one value take linear time', () => {
  assertLinearTime(
    (size) => timeBuild(`a{--x:1${'/*c*/'.repeat(size)}}`),
    100_000
  );
});

test('many values that a comment follows take linear time', () => {
  assertLinearTime((size) => timeBuild('a{--x:1/*c*/}'.repeat(size)), 20_000);
});

test('many comments that a semicolon separates from their value take linear time', () => {
  assertLinearTime(
    (size) => timeBuild(`a{${'--x:1;/*c*//*c*/'.repeat(size)}}`),
    20_000
  );
});
