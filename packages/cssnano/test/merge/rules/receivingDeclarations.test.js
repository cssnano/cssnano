import { declarationsOf } from '../../../src/ir/blockChildren.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import postcss from 'postcss';
/** @import MergeState from '../../../src/merge/rules/mergeState.js' */
import { PropertyWrites } from '../../../src/ir/propertyWrites.js';
import { appendChild } from '../../../src/ir/arenaEdits.js';
import {
  declarationKeys,
  receivingDeclarations,
} from '../../../src/ir/declarationCache.js';
import { ruleRecordOf, placeUnlinked, recordsOf } from './liveRecords.js';
import { recordDeclaration } from '../../../src/ir/tree/buildRecords.js';

/** @import {BlockRecords} from '../../../src/ir/blockRecords.js' */
/** @import {RuleRecord} from '../../../src/ir/ruleRecord.js' */

/**
 * The records of `css`, built as the run builds them, with the record of its
 * first rule.
 *
 * @param {string} css
 * @return {{state: MergeState, records: BlockRecords, record: RuleRecord}}
 */
const arenaOf = (css, consistencyChecks = false) => {
  const { root, state, records } = recordsOf(css, consistencyChecks);
  return { state, records, record: ruleRecordOf(records, root.first) };
};

/**
 * A declaration that no rule holds yet.
 *
 * @param {{state: MergeState, records: BlockRecords}} arena
 * @param {string} prop
 * @param {string} [value]
 * @return {import('../../../src/ir/declarationRecord.js').DeclarationRecord}
 */
const freshDeclaration = ({ state, records }, prop, value = '0') =>
  placeUnlinked(
    records,
    records.root.index,
    recordDeclaration(postcss.decl({ prop, value }), state.runContext)
  );

test('receivingDeclarations should return the same entry after appendChild, with the appended declaration last in kept and its write at its position', () => {
  const arena = arenaOf('a{color:red}');
  const { records, record } = arena;
  const before = receivingDeclarations(records, record.index);
  const width = freshDeclaration(arena, 'width');
  appendChild(records, record.index, width.index);
  const after = receivingDeclarations(records, record.index);
  assert.equal(after, before);
  assert.equal(after.kept.at(-1), width.index);
  assert.equal(after.writes?.lastConflict(width.keys), after.kept.length - 1);
});

test('receivingDeclarations should return a new entry with new writes after a declaration leaves the rule', () => {
  const { records, record } = arenaOf('a{color:red;width:1px}');
  const [color] = declarationsOf(records, record.index);
  const before = receivingDeclarations(records, record.index);
  records.detach(color.index);
  const after = receivingDeclarations(records, record.index);
  assert.notEqual(after, before);
  assert.equal(after.kept.includes(color.index), false);
  assert.notEqual(after.writes, before.writes);
  assert.equal(after.writes?.lastConflict(color.keys), -1);
});

test('receivingDeclarations should build the writes of an entry that declarationKeys read, with every declaration', () => {
  const arena = arenaOf('a{color:red}');
  const { records, record } = arena;
  const [color] = declarationsOf(records, record.index);
  const keys = declarationKeys(records, record.index);
  const width = freshDeclaration(arena, 'width');
  appendChild(records, record.index, width.index);
  assert.equal(keys.writes, undefined);
  const after = receivingDeclarations(records, record.index);
  assert.equal(after, keys);
  assert.equal(after.writes?.lastConflict(color.keys), 0);
  assert.equal(after.writes?.lastConflict(width.keys), 1);
});

test('receivingDeclarations should throw out of step under checks when the writes miss a declaration of the rule', () => {
  const { records, record } = arenaOf('a{color:red;width:1px}', true);
  const [color] = declarationsOf(records, record.index);
  const entry = receivingDeclarations(records, record.index);
  // The writes name only `color`, as if the append of `width` missed them.
  entry.writes = new PropertyWrites();
  entry.writes.record(color.keys, 0);
  assert.throws(
    () => receivingDeclarations(records, record.index),
    /out of step/v
  );
});

const effectsOf = (
  /** @type {BlockRecords} */ records,
  /** @type {RuleRecord} */ record
) => records.declarations.effectsOf(records, record.index);

test('effectsOf should give the same effects whether an entry is read before or after an append', () => {
  const answers = [true, false].map((readFirst) => {
    const arena = arenaOf('a{color:red}', true);
    const { records, record } = arena;
    if (readFirst) effectsOf(records, record);
    const rollback = freshDeclaration(arena, 'color', 'revert-rule');
    appendChild(records, record.index, rollback.index);
    const effects = effectsOf(records, record);
    return [effects.dependent, effects.rollsBack(rollback.keys)];
  });
  assert.deepEqual(answers, [
    [true, true],
    [true, true],
  ]);
});

test('effectsOf should not take a lone rollback for dependent when the writes of its entry are already built', () => {
  const { records, record } = arenaOf('a{color:revert-rule}', true);
  receivingDeclarations(records, record.index);
  assert.equal(effectsOf(records, record).dependent, false);
});

test('effectsOf should throw out of step under checks when the effects are stale', () => {
  const { records, record } = arenaOf('a{color:red}', true);
  effectsOf(records, record).dependent = true;
  assert.throws(() => effectsOf(records, record), /out of step/v);
});
