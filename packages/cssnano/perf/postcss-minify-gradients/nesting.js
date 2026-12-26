import { test } from 'node:test';
import { oneStagePlugin } from '../../../../util/testHelpers.js';
import minifyGradients from '../../src/plugins/postcss-minify-gradients/index.js';
import { assertLinearTime, timeOneRun } from '../merge/linearTiming.js';

const plugin = oneStagePlugin(minifyGradients);

/**
 * One run over a value of gradients nested `depth` deep, in milliseconds.
 *
 * @param {number} depth
 * @return {number}
 */
function timeOnce(depth) {
  const css = `a{background:${'linear-gradient('.repeat(depth)}red,blue${')'.repeat(depth)}}`;
  return timeOneRun(plugin, css);
}

test('minify-gradients minifies gradients nested n deep in linear time', () => {
  // Shorter than the advised 50 ms: larger inputs bring the ratio of a linear
  // pass close to the bound, while a quadratic pass already fails at this size.
  assertLinearTime(timeOnce, 20000);
});
