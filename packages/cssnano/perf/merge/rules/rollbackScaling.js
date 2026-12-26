import { describe, test } from 'node:test';
import {
  MERGE_TRANSFORMS,
  onlyTransform,
} from '../../../test/merge/onlyTransform.js';
import { presetEntryPlugin } from '../../../../../util/testHelpers.js';
import cssnano from '../../../src/index.js';
import preset from '../../../src/presets/default.js';
import { assertLinearTime, timeOneRun } from '../linearTiming.js';

const merge = onlyTransform([...MERGE_TRANSFORMS]);
const discardEmpty = presetEntryPlugin('discardEmpty');

/**
 * @param {number} count
 * @param {(index: number) => string} item
 * @return {string}
 */
const repeat = (count, item) =>
  Array.from({ length: count }, (_, i) => item(i)).join('');

/** @type {[string, (count: number) => string][]} */
const inputs = [
  [
    'same-selector rules that join a rule holding revert-rule',
    (count) => `.a{color:revert-rule}${repeat(count, (i) => `.a{--p${i}:1}`)}`,
  ],
  [
    'same-selector rules that revert-rule keeps apart',
    (count) => repeat(count, () => '.a{top:0}.a{top:revert-rule}'),
  ],
  [
    'media blocks in @scope beside a rollback',
    (count) =>
      `@scope (.a){${repeat(count, (i) => `@media print{--p${i}:1}`)}@media print{color:revert-rule}}`,
  ],
  [
    'empty rules between declarations that a rollback keeps apart',
    (count) =>
      `.a{color:red;${repeat(count, (i) => `.b{}--p${i}:1;`)}color:revert-rule}`,
  ],
  [
    'a long tail of empty rules after the last declaration',
    (count) => `.a{color:red;color:revert-rule;${repeat(count, () => '.b{}')}}`,
  ],
  [
    'empty rules between declarations beside an independent rollback',
    (count) =>
      `.a{color:revert-rule;${repeat(count, (i) => `.b{}--p${i}:1;`)}}`,
  ],
];

describe('revert-rule stays linear', () => {
  test('in keeping nested charsets beside empty declarations that are discarded', () => {
    assertLinearTime(
      (size) =>
        timeOneRun(
          () => cssnano({ preset }),
          `.a{color:red;${repeat(size, (i) => `--p${i}:1;color:;@charset "x";`)}color:revert-rule}`
        ),
      2000
    );
  });

  for (const [name, input] of inputs) {
    test(`in merging ${name}`, () => {
      assertLinearTime((size) => timeOneRun(merge, input(size)), 2000);
    });
    test(`in discardEmpty over ${name}`, () => {
      assertLinearTime((size) => timeOneRun(discardEmpty, input(size)), 8000);
    });
  }
});
