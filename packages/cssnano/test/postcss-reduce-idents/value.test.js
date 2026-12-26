import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  tokens,
  TokenType,
  walkTokens,
} from '../../src/plugins/postcss-reduce-idents/lib/value.js';
import { counter } from '../../src/plugins/postcss-reduce-idents/lib/slots.js';

/**
 * @param {string} value
 * @param {Parameters<typeof walkTokens>[1]} callback
 * @param {Parameters<typeof walkTokens>[2]} [functions]
 */
function walk(value, callback, functions) {
  walkTokens(tokens(value), callback, functions);
}

/**
 * The `[ident, position]` pair `walkTokens()` reports for every ident token.
 *
 * @param {string} value
 * @param {Parameters<typeof walkTokens>[2]} functions
 */
function identPositions(value, functions) {
  const seen = [];
  walk(
    value,
    (token, position) => {
      if (token[0] === TokenType.Ident) seen.push([token[4].value, position]);
    },
    functions
  );
  return seen;
}

describe('walkTokens()', () => {
  test('marks only the argument slots the function map names', () => {
    const seen = identPositions('counter(item, decimal)', counter.functions);
    assert.deepEqual(seen, [
      ['item', 'argument'],
      ['decimal', 'nested'],
    ]);
  });

  test('marks an ident against the function it is written in', () => {
    const seen = identPositions(
      'target-counter(attr(href), section)',
      counter.functions
    );
    assert.deepEqual(seen, [
      ['href', 'nested'],
      ['section', 'argument'],
    ]);
  });

  test('counts commas per function frame', () => {
    const seen = identPositions(
      'counters(item, ".", counter(page))',
      counter.functions
    );
    assert.deepEqual(seen, [
      ['item', 'argument'],
      ['page', 'argument'],
    ]);
  });

  test('marks idents inside substitution functions nested', () => {
    const seen = identPositions(
      'var(--item) env(--section) attr(data-label)',
      counter.functions
    );
    assert.deepEqual(seen, [
      ['--item', 'nested'],
      ['--section', 'nested'],
      ['data-label', 'nested'],
    ]);
  });

  test('marks idents nested in a substitution function through other frames', () => {
    const seen = identPositions(
      'counter(var(--counter, section))',
      counter.functions
    );
    assert.deepEqual(seen, [
      ['--counter', 'nested'],
      ['section', 'nested'],
    ]);
  });

  test('marks idents inside an unmapped function nested', () => {
    const seen = identPositions('steps(3, jump-none)', counter.functions);
    assert.deepEqual(seen, [['jump-none', 'nested']]);
  });

  test('marks an argument of a function the map knows by its slots', () => {
    const seen = identPositions('reversed(item)', new Map([['reversed', [0]]]));
    assert.deepEqual(seen, [['item', 'argument']]);
  });

  test('treats strings and comments as opaque tokens', () => {
    const kinds = [];
    walk('"counter(x)"/*counter(y)*/', (token) => {
      kinds.push(token[0]);
    });
    assert.deepEqual(kinds, [TokenType.String, TokenType.Comment]);
  });

  test('marks idents between square brackets bracketed, also inside a function', () => {
    const seen = identPositions(
      'repeat(2, [head tail] 1fr)',
      counter.functions
    );
    assert.deepEqual(seen, [
      ['head', 'bracketed'],
      ['tail', 'bracketed'],
    ]);
  });

  test('marks non-identifier tokens other, never bare', () => {
    const seen = [];
    walk(
      'counter(  item  , "x")',
      (token, position) => {
        if (token[0] !== TokenType.Ident) seen.push(position);
      },
      counter.functions
    );
    // Expect `other` for the function, whitespace runs, comma, string, and
    // closing parenthesis.
    assert.deepEqual(seen, [
      'other',
      'other',
      'other',
      'other',
      'other',
      'other',
      'other',
    ]);
  });

  test('marks a string inside a substitution function nested', () => {
    const seen = [];
    walk('var(--x, "a b")', (token, position) => {
      if (token[0] === TokenType.String) seen.push(position);
    });
    assert.deepEqual(seen, ['nested']);
  });

  test('marks bracketed idents nested inside a substitution function', () => {
    const seen = identPositions('var(--cols, [head] 1fr)', counter.functions);
    assert.deepEqual(seen, [
      ['--cols', 'nested'],
      ['head', 'nested'],
    ]);
  });

  test('survives unbalanced brackets', () => {
    const seen = identPositions('repeat(2, [a', counter.functions);
    assert.deepEqual(seen, [['a', 'bracketed']]);
  });
});
