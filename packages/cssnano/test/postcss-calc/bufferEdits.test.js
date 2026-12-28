import { test } from 'node:test';
import assert from 'node:assert/strict';
import calc from '../../src/plugins/postcss-calc/index.js';
import { ValueBuffer } from '../../src/values/valueBuffer.js';

test('postcss-calc makes one buffer edit for a value with several reductions', () => {
  const buffer = new ValueBuffer(
    'calc(1px + 2px) calc(3px + 4px) calc(5px + 6px)'
  );
  let edits = 0;
  // Every edit of a buffer ends in replaceAll.
  const replaceAll = buffer.replaceAll.bind(buffer);
  buffer.replaceAll = (list) => {
    edits++;
    replaceAll(list);
  };
  calc.create({}).forProperty('width')(buffer, 0);
  assert.equal(edits, 1);
});
