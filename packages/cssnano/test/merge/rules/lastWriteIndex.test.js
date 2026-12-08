import { childEntriesOf } from '../../../src/ir/blockChildren.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import postcss from 'postcss';
import data from '../../../script/ir/lib/propertyGroups.json' with { type: 'json' };
import LastWriteIndex from '../../../src/merge/rules/lastWriteIndex.js';
import { PropertyWrites } from '../../../src/ir/propertyWrites.js';
import { isConflictingProp } from '../../../script/ir/lib/propertyRelations.js';
import { PropertyNames } from '../../../src/ir/propertyTable.js';
import { BlockRecords } from '../../../src/ir/blockRecords.js';
import {
  BlockRecord,
  NO_AT_RULE,
  NO_PRELUDE,
  STYLESHEET,
} from '../../../src/ir/blockRecord.js';
import { createRunContext } from '../../../src/run/runContext.js';
import MergeState from '../../../src/merge/rules/mergeState.js';
import { ruleRecordOf, entryOf, buildTestRecords } from './liveRecords.js';

/** @param {string} prop */
/** The keys of a property name, as a write index takes them. */
const names = new PropertyNames();
const keys = (prop) => names.keysOf(prop);
/** A declaration record holding the keys of a property name. */
const decl = (prop) => ({ keys: keys(prop) });

// Element keys for writes that may reach any element.
const unknownElements = () => null;

// Element keys of a rule record: its selectors.
const keysOfSelectors = (record) =>
  record.elementKeys?.list.length ? record.elementKeys.list : null;

/**
 * The first node of `css`, with the records of its stylesheet.
 *
 * @param {string} css
 * @return {{node: any, records: BlockRecords}}
 */
function firstNodeWithRecords(css) {
  const root = postcss.parse(css);
  const mergeState = new MergeState(['chrome 120'], createRunContext());
  mergeState.records = buildTestRecords(root, mergeState);
  return { node: root.first, records: mergeState.records };
}

/**
 * @param {string} written
 * @param {string} queried
 * @return {boolean}
 */
function conflictsAfterWrite(written, queried) {
  const index = new LastWriteIndex();
  index.record(decl(written), 1);
  return index.conflictsSince([decl(queried)], 0);
}

/** An arena for the index calls that read no nested block. */
const noBlocks = new BlockRecords(
  new BlockRecord(STYLESHEET, '', NO_AT_RULE, '', false, NO_PRELUDE),
  false
);

// The index is an independent implementation of isConflictingProp, which stays
// the definition of when two properties set the same underlying property.
const catalogue = [
  ...data.properties,
  ...Object.keys(data.aliases),
  ...Object.keys(data.shorthands),
  'all',
  '--x',
  '--X',
  'COLOR',
  'Margin-Left',
  '-webkit-box-direction',
  '-moz-box-direction',
  '-webkit-box-flex-extra',
  '-webkit-foo',
  '-moz-foo',
  'foo-bar',
  '-webkit-foo-bar',
  '-webkit-place-x',
  'place-x',
  'place-x-y',
  'unknown-property',
];

test('last-write index agrees with isConflictingProp on every pair of known property names', () => {
  const disagreements = [];
  for (const written of catalogue) {
    const index = new LastWriteIndex();
    index.record(decl(written), 1);
    for (const queried of catalogue) {
      if (
        index.conflictsSince([decl(queried)], 0) !==
        isConflictingProp(written, queried)
      ) {
        disagreements.push([written, queried]);
      }
    }
  }
  assert.deepEqual(disagreements.slice(0, 10), []);
});

test('last-write index ignores a write at or before the position queried', () => {
  const index = new LastWriteIndex();
  index.record(decl('color'), 3);
  assert.equal(index.conflictsSince([decl('color')], 3), false);
});

test('last-write index reports a write after the position queried', () => {
  const index = new LastWriteIndex();
  index.record(decl('color'), 4);
  assert.equal(index.conflictsSince([decl('color')], 3), true);
});

test('last-write index reports a conflict when any queried declaration conflicts', () => {
  const index = new LastWriteIndex();
  index.record(decl('color'), 1);
  assert.equal(index.conflictsSince([decl('width'), decl('color')], 0), true);
});

test('last-write index reports no conflict for an empty declaration list', () => {
  const index = new LastWriteIndex();
  index.record(decl('color'), 1);
  assert.equal(index.conflictsSince([], 0), false);
});

test('last-write index: a physical margin conflicts with the flow-relative one', () => {
  assert.equal(conflictsAfterWrite('margin-inline-start', 'margin-left'), true);
});

test('last-write index: a physical margin does not conflict with another physical side', () => {
  assert.equal(conflictsAfterWrite('margin-left', 'margin-top'), false);
});

test('last-write index: a shorthand conflicts with each of its longhands', () => {
  assert.equal(conflictsAfterWrite('margin', 'margin-top'), true);
  assert.equal(conflictsAfterWrite('margin', 'margin-left'), true);
});

test('last-write index: vendor-prefixed spelling conflicts with the unprefixed property', () => {
  assert.equal(conflictsAfterWrite('-webkit-transform', 'transform'), true);
});

test('last-write index: property names are ASCII case-insensitive', () => {
  assert.equal(conflictsAfterWrite('COLOR', 'color'), true);
});

test('last-write index: all conflicts with a later write to any ordinary property', () => {
  assert.equal(conflictsAfterWrite('all', 'color'), true);
});

test('last-write index: an ordinary write conflicts with a later all', () => {
  assert.equal(conflictsAfterWrite('color', 'all'), true);
});

test('last-write index: all does not conflict with direction', () => {
  assert.equal(conflictsAfterWrite('all', 'direction'), false);
  assert.equal(conflictsAfterWrite('direction', 'all'), false);
});

test('last-write index: all does not conflict with unicode-bidi', () => {
  assert.equal(conflictsAfterWrite('all', 'unicode-bidi'), false);
});

test('last-write index: all does not conflict with custom properties', () => {
  assert.equal(conflictsAfterWrite('all', '--x'), false);
  assert.equal(conflictsAfterWrite('--x', 'all'), false);
});

test('last-write index: a custom property conflicts only with its exact, case-sensitive name', () => {
  assert.equal(conflictsAfterWrite('--x', '--x'), true);
  assert.equal(conflictsAfterWrite('--x', '--X'), false);
  assert.equal(conflictsAfterWrite('--x', 'color'), false);
});

test('last-write index: an unknown property conflicts with a later unknown write', () => {
  assert.equal(
    conflictsAfterWrite('-webkit-box-direction', '-moz-box-direction'),
    true
  );
  assert.equal(
    conflictsAfterWrite('-webkit-box-direction', '-webkit-foo'),
    true
  );
});

test('last-write index: an unknown property conflicts with a known write', () => {
  assert.equal(conflictsAfterWrite('color', '-webkit-foo'), true);
});

test('last-write index: a known property conflicts with a later unknown write', () => {
  assert.equal(conflictsAfterWrite('-webkit-foo', 'color'), true);
});

/**
 * The live entries of the stylesheet of `css`, a rule's or an at-rule's
 * block being the entries of the at-rule itself.
 *
 * @param {string} css
 */
function entriesOfFirst(css) {
  const { node, records } = firstNodeWithRecords(css);
  return childEntriesOf(
    records,
    /** @type {BlockRecord} */ (entryOf(records, node)).index
  );
}

test('last-write index: moveWrites makes the moved declarations count from the new position', () => {
  const index = new LastWriteIndex();
  index.record(decl('color'), 1);
  index.moveWrites(
    noBlocks,
    entriesOfFirst('@media print{width:1px}'),
    5,
    unknownElements
  );
  assert.equal(index.conflictsSince([decl('width')], 4), true);
  assert.equal(index.conflictsSince([decl('width')], 5), false);
});

test('last-write index: moveWrites keeps a later write to the same property', () => {
  const index = new LastWriteIndex();
  index.record(decl('color'), 7);
  index.moveWrites(
    noBlocks,
    entriesOfFirst('@media print{color:red}'),
    3,
    unknownElements
  );
  assert.equal(index.conflictsSince([decl('color')], 6), true);
});

test('last-write index: moveWrites records a rule entry under the element keys of its rule', () => {
  const { records } = firstNodeWithRecords('h1{color:red}');
  const index = new LastWriteIndex();
  index.moveWrites(
    records,
    childEntriesOf(records, records.root.index),
    5,
    keysOfSelectors
  );
  assert.equal(index.conflictsSince([decl('color')], 4, ['h2']), false);
  assert.equal(index.conflictsSince([decl('color')], 4, ['h1']), true);
});

test('property writes: lastConflict returns the position of the newest conflicting write', () => {
  const writes = new PropertyWrites();
  writes.record(keys('margin-top'), 1);
  writes.record(keys('margin'), 2);
  writes.record(keys('color'), 3);
  assert.equal(writes.lastConflict(keys('margin-left')), 2);
  assert.equal(writes.lastConflict(keys('width')), -1);
});

test('last-write index: recordNode records declarations inside @media, @supports and @container', () => {
  for (const css of [
    '@media print{.a{color:red}}',
    '@supports (display:grid){.a{color:red}}',
    '@container (min-width:1px){.a{color:red}}',
  ]) {
    const { node, records } = firstNodeWithRecords(css);
    const index = new LastWriteIndex();
    index.recordNode(records, entryOf(records, node), 1, unknownElements);
    assert.equal(index.conflictsSince([decl('color')], 0), true, css);
    assert.equal(index.conflictsSince([decl('width')], 0), false, css);
  }
});

test('last-write index: recordNode records declarations of nested rules', () => {
  const { node, records } = firstNodeWithRecords(
    '.a{width:1px;& .b{color:red}}'
  );
  const index = new LastWriteIndex();
  index.recordNode(records, entryOf(records, node), 1, unknownElements);
  assert.equal(index.conflictsSince([decl('color')], 0), true);
});

test('last-write index: recordNode given the record of a rule that holds a block records the declarations of its nested rules', () => {
  const { node, records } = firstNodeWithRecords(
    '.a{width:1px;& .b{color:red}}'
  );
  const index = new LastWriteIndex();
  index.recordNode(records, ruleRecordOf(records, node), 1, unknownElements);
  assert.equal(index.conflictsSince([decl('color')], 0), true);
});

test('last-write index: recordNode treats an at-rule it cannot analyse as a barrier', () => {
  for (const css of [
    '@layer x{.a{color:red}}',
    '@scope (.x){.a{color:red}}',
    '@unknown x{.a{color:red}}',
    '@import "x.css";',
  ]) {
    const { node, records } = firstNodeWithRecords(css);
    const index = new LastWriteIndex();
    index.recordNode(records, entryOf(records, node), 1, unknownElements);
    assert.equal(index.conflictsSince([decl('width')], 0), true, css);
  }
});

test('last-write index: recordNode ignores a @layer statement, which sets only the layer order', () => {
  const { node, records } = firstNodeWithRecords('@layer base,theme;');
  const index = new LastWriteIndex();
  index.recordNode(records, entryOf(records, node), 1, unknownElements);
  assert.equal(index.conflictsSince([decl('width')], 0), false);
});

test('last-write index: recordNode ignores comments', () => {
  const { node, records } = firstNodeWithRecords('/* note */');
  const index = new LastWriteIndex();
  index.recordNode(records, entryOf(records, node), 1, unknownElements);
  assert.equal(index.conflictsSince([decl('color')], 0), false);
});

const importantDecl = (prop) => ({ keys: keys(prop), important: true });

test('last-write index: a normal write does not conflict with an important declaration', () => {
  const index = new LastWriteIndex();
  index.record(decl('color'), 1);
  assert.equal(index.conflictsSince([importantDecl('color')], 0), false);
});

test('last-write index: an important write does not conflict with a normal declaration', () => {
  const index = new LastWriteIndex();
  index.record(importantDecl('color'), 1);
  assert.equal(index.conflictsSince([decl('color')], 0), false);
});

test('last-write index: a write conflicts with a declaration of its own importance', () => {
  const index = new LastWriteIndex();
  index.record(importantDecl('color'), 1);
  assert.equal(index.conflictsSince([importantDecl('color')], 0), true);
});
