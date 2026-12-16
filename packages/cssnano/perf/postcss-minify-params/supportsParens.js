import { test } from 'node:test';
import { oneStagePlugin } from '../../../../util/testHelpers.js';
import minifyParams from '../../src/plugins/postcss-minify-params/index.js';
import { assertLinearTime, timeOneRun } from '../merge/linearTiming.js';

const plugin = oneStagePlugin(minifyParams);

/**
 * One run of the whole plugin over `count` sibling pairs of redundant
 * parentheses joined by `and`, in milliseconds.
 *
 * @param {number} count
 * @return {number}
 */
function timeSideBySide(count) {
  const operands = Array.from({ length: count }, () => '((a:b))').join(' and ');
  return timeOneRun(plugin, `@supports ${operands} {a{color:red}}`);
}

/**
 * One run of the whole plugin over a `depth`-deep stack of redundant
 * parentheses around one feature, in milliseconds.
 *
 * @param {number} depth
 * @return {number}
 */
function timeNested(depth) {
  const css = `@supports ${'('.repeat(depth)}a:b${')'.repeat(depth)} {a{color:red}}`;
  return timeOneRun(plugin, css);
}

test('minify-params drops parentheses around groups side by side in linear time', () => {
  assertLinearTime(timeSideBySide, 20000);
});

test('minify-params drops parentheses around nested groups in linear time', () => {
  assertLinearTime(timeNested, 60000);
});
