import { test } from 'node:test';
import { onlyTransform } from '../../../test/merge/onlyTransform.js';
import { assertLinearTime, timeOneRun } from '../linearTiming.js';
const plugin = onlyTransform(['mergeRules']);

/**
 * @param {number} count
 * @return {string} `count` pairs of media blocks, each block of a pair crossing
 * a write of `width` that a later rule of the same selector overrides; every
 * pair writes the same property, so the writes of one property grow with the input
 */
function overriddenPairs(count) {
  let css = '';
  for (let i = 1; i <= count; i++) {
    css += `@media (min-width:${i}px){.f${i}{width:1px}}.bar{width:2px}@media (min-width:${i}px){.bar{width:3px}}`;
  }
  return css;
}

test('moving blocks down past writes that later rules override takes linear time as the writes grow', () => {
  assertLinearTime((size) => timeOneRun(plugin, overriddenPairs(size)), 1500);
});
