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
  ['outer', '<x> | d'],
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

test('keywordGroupsOf ignores the alternatives around the || sequence', () => {
  assert.deepStrictEqual(keywordGroupsOf('none | [ a || b ] | c', grammars), [
    ['a'],
    ['b'],
  ]);
});

test('keywordGroupsOf accepts leading keywords followed by a plain sequence', () => {
  assert.deepStrictEqual(keywordGroupsOf('normal | a || b', grammars), [
    ['a'],
    ['b'],
  ]);
});

test('keywordGroupsOf writes a function without its arguments', () => {
  assert.deepStrictEqual(keywordGroupsOf('f( <x># ) || a', grammars), [
    ['f()'],
    ['a'],
  ]);
});

test('keywordGroupsOf writes a function reference as a function', () => {
  assert.deepStrictEqual(keywordGroupsOf('<g()> || a', grammars), [
    ['g()'],
    ['a'],
  ]);
});

test('keywordGroupsOf collects the members of nested types', () => {
  assert.deepStrictEqual(keywordGroupsOf('<outer> || c', grammars), [
    ['a', 'b', 'd'],
    ['c'],
  ]);
});

test('keywordGroupsOf rejects two alternatives that each contain ||', () => {
  assert.throws(
    () => keywordGroupsOf('[ a || b ] | [ c || d ]', grammars),
    /one alternative with \|\|/v
  );
});

test('keywordGroupsOf rejects the && combinator, which requires every component', () => {
  assert.throws(
    () => keywordGroupsOf('a || [ b && c ]', grammars),
    /Unsupported keyword group/v
  );
});

test('keywordGroupsOf rejects a group that nests another sequence', () => {
  assert.throws(
    () => keywordGroupsOf('a || [ b || c ]', grammars),
    /Unsupported keyword group/v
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
    /Unsupported keyword group/v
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
