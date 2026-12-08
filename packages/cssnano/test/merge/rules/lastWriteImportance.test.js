import assert from 'node:assert/strict';
import { test } from 'node:test';
import LastWriteIndex from '../../../src/merge/rules/lastWriteIndex.js';
import { PropertyNames } from '../../../src/ir/propertyTable.js';

const names = new PropertyNames();

/**
 * @param {string} prop
 * @param {boolean} important
 */
const write = (prop, important) => ({ keys: names.keysOf(prop), important });

// A normal and an !important declaration of one property never conflict as
// writes that could both win, so the index keeps them in separate lanes.
test('should find an !important declaration conflicting with a later !important write', () => {
  const index = new LastWriteIndex();
  index.record(write('color', true), 0);
  assert.equal(index.conflictsSince([write('color', true)], -1), true);
});

test('should not find a normal declaration conflicting with a later !important write', () => {
  const index = new LastWriteIndex();
  index.record(write('color', true), 0);
  assert.equal(index.conflictsSince([write('color', false)], -1), false);
});

test('should find a normal declaration conflicting with a later normal write', () => {
  const index = new LastWriteIndex();
  index.record(write('color', false), 0);
  assert.equal(index.conflictsSince([write('color', false)], -1), true);
});

test('should not find an !important declaration conflicting with a later normal write', () => {
  const index = new LastWriteIndex();
  index.record(write('color', false), 0);
  assert.equal(index.conflictsSince([write('color', true)], -1), false);
});
