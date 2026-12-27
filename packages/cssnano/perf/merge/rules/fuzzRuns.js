import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  firstRunFailure,
  generateRunCases,
} from '../../../script/merge/rules/lib/fuzzRuns.js';
import '../../../script/merge/enableChecks.js';

for (const seed of [7, 0xc0ffee]) {
  test(`declaration-run fuzzer seed ${seed} preserves every computed style through the default preset`, () => {
    assert.equal(firstRunFailure(generateRunCases(seed, 1000)), undefined);
  });
}
