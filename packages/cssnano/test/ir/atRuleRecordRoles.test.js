import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NO_ROLE,
  ROLE_BARRIER,
  ROLE_CONDITIONAL,
  ROLE_TRANSPARENT,
  atRuleKindOf,
  NO_AT_RULE,
} from '../../src/ir/atRuleKinds.js';
import {
  COMMENT,
  AT_RULE_BLOCK,
  AT_RULE_STATEMENT,
  BlockRecord,
  NodeEntry,
  NO_PRELUDE,
} from '../../src/ir/blockRecord.js';

// Each record takes the category of its name, as the build gives it.
const block = (name) =>
  new BlockRecord(
    AT_RULE_BLOCK,
    '',
    atRuleKindOf(name),
    name,
    false,
    NO_PRELUDE
  );
const statement = (name) =>
  new NodeEntry(
    AT_RULE_STATEMENT,
    '',
    atRuleKindOf(name),
    name,
    false,
    NO_PRELUDE
  );

test('should hold the role of an at-rule block on its record', () => {
  assert.deepEqual(
    ['media', 'font-face', 'layer'].map((name) => block(name).role),
    [ROLE_CONDITIONAL, ROLE_TRANSPARENT, ROLE_BARRIER]
  );
});

test('should hold the role of an at-rule statement on its record', () => {
  assert.deepEqual(
    ['layer', 'import'].map((name) => statement(name).role),
    [ROLE_TRANSPARENT, ROLE_BARRIER]
  );
});

test('should give a comment no role', () => {
  const comment = new NodeEntry(COMMENT, '', NO_AT_RULE, '', false, NO_PRELUDE);
  assert.equal(comment.role, NO_ROLE);
});

test('should hold the order key of an at-rule block without its vendor prefix', () => {
  assert.deepEqual(
    ['-webkit-keyframes', 'keyframes', '-ms-viewport'].map(
      (name) => block(name).orderKey
    ),
    ['keyframes', 'keyframes', 'viewport']
  );
});

test('should hold the order key of an at-rule statement without its vendor prefix', () => {
  assert.equal(statement('-moz-layer').orderKey, 'layer');
});
