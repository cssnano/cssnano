import { test } from 'node:test';
import { onlyTransform } from '../../../test/merge/onlyTransform.js';
import { assertLinearTime, timeOneRun } from '../linearTiming.js';
const plugin = onlyTransform(['mergeRules']);

/**
 * @param {number} count
 * @return {string} `count` writes of `width` that the later block overrides
 * only after `count` other declarations
 */
function longRules(count) {
  const writes = 'width:2px;'.repeat(count);
  const others = 'top:0;'.repeat(count);
  return `@media print{.foo{width:1px}}.bar{${writes}}@media print{.bar{${others}width:3px}}`;
}

test('checking the overrides of a long rule takes linear time as its declarations grow', () => {
  assertLinearTime((size) => timeOneRun(plugin, longRules(size)), 1500);
});
