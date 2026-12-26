import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import postcss from 'postcss';
import cssnano from '../../../src/index.js';
import advancedPreset from '../../../src/presets/advanced.js';
import defaultPreset from '../../../src/presets/default.js';
import litePreset from '../../../src/presets/lite.js';
import { buildRecords } from '../../../src/ir/tree/buildRecords.js';
import { enableConsistencyChecks } from '../../../src/run/consistencyChecks.js';
import { createRunContext } from '../../../src/run/runContext.js';

const LIMIT = 512;

/**
 * @param {string} prelude
 * @param {number} depth
 * @param {string} [sibling] a rule beside each nested block
 * @return {string} `depth` blocks, each inside the one before, one per line
 */
function nested(prelude, depth, sibling = '') {
  return `${`${sibling}${prelude}{\n`.repeat(depth)}color:red${'}'.repeat(depth)}`;
}

/** @param {string} css */
function build(css) {
  return buildRecords(postcss.parse(css), createRunContext());
}

describe('the nesting limit of the build', () => {
  for (const [kind, prelude] of [
    ['at-rules', '@media print'],
    ['style rules', 'a'],
  ]) {
    test(`accepts ${kind} nested ${LIMIT} deep`, () => {
      assert.doesNotThrow(() => build(nested(prelude, LIMIT)));
    });

    test(`rejects ${kind} nested ${LIMIT + 1} deep at the position of the block`, () => {
      assert.throws(() => build(nested(prelude, LIMIT + 1)), {
        name: 'CssSyntaxError',
        reason: `Nesting exceeds the limit of ${LIMIT} levels`,
        line: LIMIT + 1,
        column: 1,
      });
    });
  }

  test('counts the depth of sibling blocks from their common level', () => {
    const block = nested('a', LIMIT);
    assert.doesNotThrow(() => build(block + block));
  });
});

describe('a preset at the nesting limit', () => {
  before(() => enableConsistencyChecks());
  after(() => enableConsistencyChecks(false));

  for (const [name, preset] of Object.entries({
    default: defaultPreset,
    lite: litePreset,
    advanced: advancedPreset,
  })) {
    test(`${name} minifies style rules nested ${LIMIT} deep with siblings`, async () => {
      const css = nested('a', LIMIT, 'b{color:red}c{color:red}');
      await assert.doesNotReject(async () => {
        await cssnano({ preset }).process(css, { from: undefined });
      });
    });

    test(`${name} minifies at-rules nested ${LIMIT} deep with siblings`, async () => {
      const css = `a{${nested('@media print', LIMIT - 1, 'b{color:red}c{color:red}')}}`;
      await assert.doesNotReject(async () => {
        await cssnano({ preset }).process(css, { from: undefined });
      });
    });
  }
});
