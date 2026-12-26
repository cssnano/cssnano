import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  assertRunCoverage,
  firstRunFailure,
  generateRunCases,
} from '../../../script/merge/rules/lib/fuzzRuns.js';
import { computedStyles } from '../../../script/merge/rules/lib/cascadeOracle.js';
import { checkCascade } from '../../../script/merge/rules/lib/fuzzCascadeCheck.js';

test('the declaration-run fuzzer generates deterministic cases', () => {
  assert.deepEqual(generateRunCases(7, 40), generateRunCases(7, 40));
});

test('declaration-run cases cover every separator and block', () => {
  assert.doesNotThrow(() => assertRunCoverage(generateRunCases(7, 300)));
});

test('the declaration-run coverage check rejects a corpus that misses a separator', () => {
  assert.throws(() => assertRunCoverage(generateRunCases(7, 1)), /missing/v);
});

for (const separator of [
  '@charset "x";',
  '@keyframes k{to{top:0}}',
  '@counter-style k{system:cyclic}',
]) {
  test(`computed styles end a run of declarations at ${separator}`, () => {
    assert.equal(
      computedStyles(`.a{color:red;${separator}color:revert-rule}`).get('div.a')
        ?.color,
      'red'
    );
  });

  test(`the cascade check reports the runs joined by removing ${separator}`, () => {
    const failure = checkCascade(
      `.a{color:red;${separator}color:revert-rule}`,
      () => ({ css: '.a{color:red;color:revert-rule}', terminated: false })
    );
    assert.equal(failure?.reason, 'computed style changed');
  });
}

test('the default preset keeps the computed styles of declaration-run cases', () => {
  assert.equal(firstRunFailure(generateRunCases(7, 40)), undefined);
});
