import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import {
  ADDITIVE_DEFINITION,
  DEFINITION,
  ROLE_BARRIER,
  ROLE_CONDITIONAL,
  ROLE_TRANSPARENT,
  atRuleKindOf,
  atRuleRoleOf,
  onlyGroupsStyleRules,
} from '../../src/ir/atRuleKinds.js';

const require = createRequire(import.meta.url);
const spec = require('@webref/css/css.json');
// Folded names of the at-rules the spec lists, without the leading `@`.
const specNames = spec.atrules
  .map((entry) => entry.name.slice(1).toLowerCase())
  .toSorted();

/**
 * @param {string} name a folded at-rule name
 * @param {boolean} block whether the at-rule has a block
 */
const atRuleRoleOfName = (name, block) =>
  atRuleRoleOf(atRuleKindOf(name), block);

test('should treat only the conditional group rules of the spec as conditional', () => {
  const conditional = specNames.filter(
    (name) => atRuleRoleOfName(name, true) === ROLE_CONDITIONAL
  );
  assert.deepEqual(conditional, ['container', 'media', 'supports']);
});

// A @position-try holds properties, not descriptors.
test('should treat as definitions only at-rules that hold descriptors in the spec, and @position-try', () => {
  const withoutDescriptors = spec.atrules
    .filter((entry) => entry.descriptors.length === 0)
    .map((entry) => entry.name.slice(1).toLowerCase())
    .filter((name) =>
      [DEFINITION, ADDITIVE_DEFINITION].includes(atRuleKindOf(name))
    );
  assert.deepEqual(withoutDescriptors, ['position-try']);
});

test('should treat a group of style rules other than a conditional one as a barrier', () => {
  const groups = specNames.filter(
    (name) =>
      onlyGroupsStyleRules(atRuleKindOf(name)) &&
      atRuleRoleOfName(name, true) === ROLE_BARRIER
  );
  assert.deepEqual(groups, ['scope', 'starting-style']);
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

test('should treat a definition that never replaces an earlier one as transparent', () => {
  assert.equal(atRuleRoleOfName('font-face', true), ROLE_TRANSPARENT);
});
