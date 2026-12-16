import { test } from 'node:test';
import { oneStagePlugin } from '../../../../util/testHelpers.js';
import minifyParams from '../../src/plugins/postcss-minify-params/index.js';
import { assertLinearTime, timeOneRun } from '../merge/linearTiming.js';

const plugin = oneStagePlugin(minifyParams);

/**
 * One run of the whole plugin over a `selector()` nested `depth` `:is()`
 * groups deep, with `depth` descendant combinators in the innermost group, in
 * milliseconds.
 *
 * @param {number} depth
 * @return {number}
 */
function timeOnce(depth) {
  const css = `@supports selector(${':is('.repeat(depth)}${'a > '.repeat(depth)}a${')'.repeat(depth)}) {a{color:red}}`;
  return timeOneRun(plugin, css);
}

test('minify-params keeps selector() spaces in linear time', () => {
  assertLinearTime(timeOnce, 32000);
});
