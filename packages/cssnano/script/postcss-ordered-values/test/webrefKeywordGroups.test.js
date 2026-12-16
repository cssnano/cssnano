import { test } from 'node:test';
import assert from 'node:assert';
import {
  keywordGroupsOf,
  serialize,
  validate,
} from '../lib/webrefKeywordGroups.js';

const grammars = new Map([
  ['x', '[ a | b ]'],
  ['missing-group', 'a || b'],
]);

test('keywordGroupsOf keeps the order of bracketed and plain groups', () => {
  assert.deepStrictEqual(keywordGroupsOf('[ a | b ] || c', grammars), [
    ['a', 'b'],
    ['c'],
  ]);
});

test('keywordGroupsOf drops a leading keyword and follows a type reference', () => {
  assert.deepStrictEqual(keywordGroupsOf('none | [ <x> || c ]', grammars), [
    ['a', 'b'],
    ['c'],
  ]);
});

test('keywordGroupsOf parses a bracket written without a space before it', () => {
  assert.deepStrictEqual(keywordGroupsOf('none | [ a || b]', grammars), [
    ['a'],
    ['b'],
  ]);
});

test('keywordGroupsOf rejects leading keywords followed by a plain sequence', () => {
  assert.throws(
    () => keywordGroupsOf('normal | a || b', grammars),
    /Expected a bracketed sequence/v
  );
});

test('keywordGroupsOf rejects the && combinator, which requires every component', () => {
  assert.throws(
    () => keywordGroupsOf('a && b', grammars),
    /Unsupported keyword group/v
  );
});

test('keywordGroupsOf rejects a group that nests another sequence', () => {
  assert.throws(
    () => keywordGroupsOf('a || [ b || c ]', grammars),
    /Expected a keyword/v
  );
});

test('keywordGroupsOf rejects a type reference that webref does not define', () => {
  assert.throws(
    () => keywordGroupsOf('a || <undefined-type>', grammars),
    /does not define <undefined-type>/v
  );
});

test('keywordGroupsOf rejects a type whose grammar is not a keyword list', () => {
  assert.throws(
    () => keywordGroupsOf('a || <missing-group>', grammars),
    /is not a keyword group/v
  );
});

test('validate accepts property groups with two disjoint groups', () => {
  assert.doesNotThrow(() => validate({ 'x-prop': [['a'], ['b', 'c']] }));
});

test('validate rejects a property with a single group', () => {
  assert.throws(
    () => validate({ 'x-prop': [['a', 'b']] }),
    /two keyword groups/v
  );
});

test('validate rejects a word that appears in two groups', () => {
  assert.throws(
    () => validate({ 'x-prop': [['a'], ['a', 'b']] }),
    /in two groups/v
  );
});

test('serialize ends the JSON with a newline', () => {
  assert.ok(serialize({ 'x-prop': [['a'], ['b']] }).endsWith('}\n'));
});
