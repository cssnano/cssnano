import { test } from 'node:test';
import {
  MERGE_TRANSFORMS,
  onlyTransform,
} from '../../../test/merge/onlyTransform.js';
import { assertLinearTime, timeOneRun } from '../linearTiming.js';

const merge = onlyTransform([...MERGE_TRANSFORMS]);

/**
 * @param {number} count
 * @param {(index: number) => string} item
 * @return {string}
 */
const repeat = (count, item) =>
  Array.from({ length: count }, (_, i) => item(i)).join('');

test('joining small rules of one selector after a large rule takes linear time', () => {
  assertLinearTime(
    (size) =>
      timeOneRun(
        merge,
        `.b{${repeat(size, (i) => `--b${i}:1;`)}}${repeat(size, (i) => `.a{--a${i}:1}`)}`
      ),
    4000
  );
});

test('joining small rollbacks of the selector of a large rule takes linear time', () => {
  assertLinearTime(
    (size) =>
      timeOneRun(
        merge,
        `.a{${repeat(size, (i) => `--p${i}:1;`)}}${repeat(size, (i) => `.a{--p${i}:revert-rule}`)}`
      ),
    4000
  );
});
