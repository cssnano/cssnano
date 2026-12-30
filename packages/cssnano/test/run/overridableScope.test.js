import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import postcss from 'postcss';
import { createRunContext } from '../../src/run/runContext.js';
import { runDriver } from '../../src/run/runDriver.js';
import { walkDown } from '../../src/run/walkDown.js';

/**
 * The context of each overridable at-rule of `css`, in document order. Two with
 * one context have the same name and apply under the same circumstances.
 *
 * @param {string} css
 * @return {number[]}
 */
function contextsOf(css) {
  const context = createRunContext();
  const { records } = runDriver.build(postcss.parse(css), context);
  return walkDown(records, context).map(
    (index) =>
      /** @type {import('../../src/ir/blockRecord.js').BlockRecord} */ (
        records.entry(index)
      ).context
  );
}

describe('the scope of an overridable at-rule', () => {
  test('two keyframes of one name at the top level share a scope', () => {
    const [first, second] = contextsOf('@keyframes a{}@keyframes a{}');
    assert.equal(first, second);
  });

  test('two keyframes of different names at the top level do not share a scope', () => {
    const [first, second] = contextsOf('@keyframes a{}@keyframes b{}');
    assert.notEqual(first, second);
  });

  test('two keyframes of one name in equal media queries share a scope', () => {
    const [first, second] = contextsOf(
      '@media (x){@keyframes a{}}@media (x){@keyframes a{}}'
    );
    assert.equal(first, second);
  });

  test('two keyframes of one name in media queries with different preludes do not share a scope', () => {
    const [first, second] = contextsOf(
      '@media (x){@keyframes a{}}@media (y){@keyframes a{}}'
    );
    assert.notEqual(first, second);
  });

  test('a rule around a keyframes, which makes it invalid, separates its scope from a top-level one', () => {
    const [first, second] = contextsOf('a{@keyframes x{}}@keyframes x{}');
    assert.notEqual(first, second);
  });

  test('keyframes under a media query and under a supports query with one prelude do not share a scope', () => {
    const [first, second] = contextsOf(
      '@media (x){@keyframes a{}}@supports (x){@keyframes a{}}'
    );
    assert.notEqual(first, second);
  });

  for (const name of ['layer', 'unknown']) {
    test(`keyframes in two @${name} blocks that are not known to be one do not share a scope`, () => {
      const [first, second] = contextsOf(
        `@${name}{@keyframes a{}}@${name}{@keyframes a{}}`
      );
      assert.notEqual(first, second);
    });
  }
});

describe('the overridable at-rules of a stylesheet', () => {
  test('a keyframes statement, which is invalid, is not collected', () => {
    assert.deepEqual(contextsOf('@keyframes x;'), []);
  });

  test('a comment and an at-rule that is not overridable are not collected', () => {
    assert.deepEqual(contextsOf('/*c*/@media x{}'), []);
  });
});
