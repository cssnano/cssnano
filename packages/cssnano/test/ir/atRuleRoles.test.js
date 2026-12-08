import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import {
  ROLE_BARRIER,
  ROLE_CONDITIONAL,
  ROLE_TRANSPARENT,
  TRANSPARENT_BLOCK_NAMES,
  atRuleRoleOfName,
} from '../../src/ir/blockRecord.js';

const require = createRequire(import.meta.url);
const spec = require('@webref/css/css.json');
// Folded names of the at-rules the spec lists, without the leading `@`.
const specNames = spec.atrules
  .map((entry) => entry.name.slice(1).toLowerCase())
  .toSorted();

test('should treat only the conditional group rules of the spec as conditional', () => {
  const conditional = specNames.filter(
    (name) => atRuleRoleOfName(name, true) === ROLE_CONDITIONAL
  );
  assert.deepEqual(conditional, ['container', 'media', 'supports']);
});

test('should list only spec at-rules as transparent blocks', () => {
  for (const name of TRANSPARENT_BLOCK_NAMES) {
    assert.ok(specNames.includes(name), name);
  }
});

test('should treat a @layer statement, which only declares layer order, as transparent', () => {
  assert.equal(atRuleRoleOfName('layer', false), ROLE_TRANSPARENT);
});

test('should treat a @layer block, which gives its rules their layer, as a barrier', () => {
  assert.equal(atRuleRoleOfName('layer', true), ROLE_BARRIER);
});

test('should treat an unknown at-rule statement, whose position may matter, as a barrier', () => {
  assert.equal(atRuleRoleOfName('foo', false), ROLE_BARRIER);
});

test('should treat an unknown at-rule block, which may hold style rules, as a barrier', () => {
  assert.equal(atRuleRoleOfName('foo', true), ROLE_BARRIER);
});

test('should treat an unknown at-rule that merely contains keyframes in its name as a barrier', () => {
  assert.equal(atRuleRoleOfName('my-keyframes-polyfill', true), ROLE_BARRIER);
});

test('should treat a vendor-prefixed keyframes block as transparent', () => {
  assert.equal(atRuleRoleOfName('-webkit-keyframes', true), ROLE_TRANSPARENT);
});

test('should treat an @import statement as a barrier', () => {
  assert.equal(atRuleRoleOfName('import', false), ROLE_BARRIER);
});

// Dropped from the specs, so it is not in the transparent list.
test('should treat the legacy @-ms-viewport block, which holds only viewport descriptors, as transparent', () => {
  assert.equal(atRuleRoleOfName('-ms-viewport', true), ROLE_TRANSPARENT);
});
