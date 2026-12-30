import assert from 'node:assert/strict';
import { test } from 'node:test';
import mdnData from 'mdn-data';
import { pairFamilies } from '../../../src/merge/longhand/decl/pairForms.js';

const { properties } = mdnData.css;

/**
 * The initial value `mdn-data` gives a longhand. It has no `row-rule-*`, which
 * takes the values of `column-rule-*`. The initial `outline-color` differs by
 * engine, so the families leave it undefined.
 *
 * @param {string} longhand
 * @return {string | undefined}
 */
function specifiedInitial(longhand) {
  if (longhand === 'outline-color') return undefined;
  const name = longhand.replace(/^row-rule-/v, 'column-rule-');
  return String(properties[name].initial).toLowerCase();
}

for (const { shorthand, longhands, initials } of pairFamilies) {
  test(`${shorthand} has the initial values of its longhands`, () => {
    assert.deepEqual(initials, longhands.map(specifiedInitial));
  });
}
