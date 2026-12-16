import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import classifyTime from '../../src/plugins/postcss-ordered-values/lib/isTime.js';
import isColor from '../../src/plugins/postcss-ordered-values/lib/isColor.js';
import { tokensText } from '../../src/values/tokensText.js';
import {
  isDelim,
  isPercentage,
  isString,
  isUrl,
  name,
  tokenizeValue as tokenizeTokens,
} from '../../src/plugins/postcss-ordered-values/lib/tokenize.js';
import cssnanoUtils from '#utils';

/** The tokens of a value text, as a stage reads them. */
const tokenizeValue = (text) => tokenizeTokens(cssnanoUtils.tokens(text));

describe('Tokenization', () => {
  test('does not treat non-CSS whitespace as a value delimiter', () => {
    const parsed = tokenizeValue(`1px${String.fromCharCode(160)}2px`);
    assert.deepEqual(
      parsed.terms.map((term) => tokensText(term.tokens)),
      [`1px${String.fromCharCode(160)}2px`]
    );
  });

  test('tokenization preserves escaped names and nested separators as one term', () => {
    const parsed = tokenizeValue('opacity 1s v\\61r(--x, min(1s, 2s))');

    assert.deepEqual(
      parsed.arguments.map((argument) =>
        argument.map((term) => tokensText(term.tokens))
      ),
      [['opacity', '1s', 'v\\61r(--x, min(1s, 2s))']]
    );
    assert.strictEqual(parsed.abort, true);
  });

  test('tokenization keeps bracketed names and quoted URLs atomic', () => {
    const parsed = tokenizeValue('[line name] url("a,b") 1fr');

    assert.deepEqual(
      parsed.terms.map((term) => tokensText(term.tokens)),
      ['[line name]', 'url("a,b")', '1fr']
    );
  });

  test('tokenization aborts on mismatched or unclosed delimiters', () => {
    for (const value of ['a (b]', 'a [b)', 'a {b', 'a (b']) {
      assert.equal(tokenizeValue(value).abort, true, value);
    }
  });

  test('tokenization classifies string terms', () => {
    const parsed = tokenizeValue('"fade" ident 1s 2');
    assert.strictEqual(isString(parsed.terms[0]), true);
    assert.strictEqual(isString(parsed.terms[1]), false);
    assert.strictEqual(isString(parsed.terms[2]), false);
    assert.strictEqual(isString(parsed.terms[3]), false);
  });

  test('tokenization classifies percentage terms', () => {
    const parsed = tokenizeValue('50% ident 1s 2');
    assert.strictEqual(isPercentage(parsed.terms[0]), true);
    assert.strictEqual(isPercentage(parsed.terms[1]), false);
    assert.strictEqual(isPercentage(parsed.terms[2]), false);
    assert.strictEqual(isPercentage(parsed.terms[3]), false);
  });

  test('tokenization classifies url terms', () => {
    const parsed = tokenizeValue(
      'url("foo.png") url(bar.png) other("foo") ident'
    );
    assert.strictEqual(isUrl(parsed.terms[0]), true);
    assert.strictEqual(isUrl(parsed.terms[1]), true);
    assert.strictEqual(isUrl(parsed.terms[2]), false);
    assert.strictEqual(isUrl(parsed.terms[3]), false);
  });

  test('tokenization classifies delimiter terms and character matching', () => {
    const parsed = tokenizeValue('10px / 20px');
    assert.strictEqual(isDelim(parsed.terms[0]), false);
    assert.strictEqual(isDelim(parsed.terms[1]), true);
    assert.strictEqual(isDelim(parsed.terms[1], '/'), true);
    assert.strictEqual(isDelim(parsed.terms[1], ','), false);
    assert.strictEqual(isDelim(parsed.terms[2]), false);
  });

  test('tokenization aborts on malformed strings and urls', () => {
    assert.strictEqual(tokenizeValue('"unterminated\n10px').abort, true);
    assert.strictEqual(tokenizeValue('url(foo"bar)').abort, true);
  });
});

describe('Time classification', () => {
  test('classifies direct terms without math parsing', () => {
    for (const [value, expected] of [
      ['1s', { isMath: false, dimension: 'time', isNonNegative: true }],
      ['-1s', { isMath: false, dimension: 'time', isNonNegative: false }],
      ['-0s', { isMath: false, dimension: 'time', isNonNegative: false }],
      ['1deg', { isMath: false, dimension: 'angle', isNonNegative: false }],
      [
        '1px',
        { isMath: false, dimension: 'dimension:px', isNonNegative: false },
      ],
      ['1', { isMath: false, dimension: 'number', isNonNegative: false }],
      ['fade', { isMath: false, dimension: null, isNonNegative: false }],
    ]) {
      assert.deepEqual(classifyTime(tokenizeValue(value).terms[0]), expected);
    }
  });

  test('keeps a unit that differs only by a Kelvin sign distinct from its ASCII lowercase', () => {
    assert.notEqual(
      classifyTime(tokenizeValue('1\\212Ahz').terms[0]).dimension,
      classifyTime(tokenizeValue('1khz').terms[0]).dimension
    );
  });

  test('does not add calc() terms whose units differ only by a Kelvin sign', () => {
    assert.equal(
      classifyTime(tokenizeValue('calc(1khz + 1\\212Ahz)').terms[0]).dimension,
      null
    );
  });

  for (const value of ['1s', '1ms']) {
    test(`${value} is a time`, () => {
      assert.equal(
        classifyTime(tokenizeValue(value).terms[0]).dimension,
        'time'
      );
    });
  }

  for (const value of [
    '1px',
    '1%',
    '1deg',
    '1',
    'calc(1s / 1s)',
    'calc(1s * sin(0, 1))',
    'calc(1s * sin(1s))',
    'calc(1s * sin(10px))',
    'calc(1s * asin(0.5))',
    'calc(1s * sqrt(4s))',
    'calc(1s * pow(2s, 3))',
    'calc(1s * pow(2))',
    'calc(1s * sqrt(4, 2))',
    'calc(1s * log(10, 2, 3))',
    'calc(1s * exp())',
    'calc(1s + sin(0))',
    'calc(sin(0))',
    'calc(asin(0.5))',
    'calc(1s)*2',
    'sign(50px)',
    'atan2(1s, 2s)',
    'sqrt(4)',
    'pow(2, 3)',
    'log(10)',
    'exp(1)',
    'cos(0deg)',
    'tan(0deg)',
    'calc(1s + calc(1s)*2)',
    'calc(1 / 1s)',
    'round(1s)',
    'calc(1s * round(1s))',
    'calc(1s * round(1s, 200ms))',
    'calc(max(1s, 10px))',
    'calc(1s (2s))',
    'calc(1s + + 2s)',
    'calc((1s, 2s))',
    'min(, 1s)',
    'calc(1s]',
    'calc(1s',
    'mod(10s, 3px)',
    'hypot(3s, 4px)',
    'calc(1s + 1px)',
    'calc(1s * 1px)',
  ]) {
    test(`${value} is not a time`, () => {
      assert.notEqual(
        classifyTime(tokenizeValue(value).terms[0]).dimension,
        'time'
      );
    });
  }

  for (const value of ['calc(1s +)']) {
    test(`${value} is not classified as a direct time`, () => {
      assert.deepEqual(classifyTime(tokenizeValue(value).terms[0]), {
        isMath: true,
        dimension: null,
        isNonNegative: false,
      });
    });
  }

  for (const value of [
    'calc(1s + 2s)',
    'calc(1s * 2)',
    'min(1s)',
    'max(100ms)',
    'min(1s, 2s)',
    'clamp(1ms, calc(1s + 1s), 3s)',
    'calc(1s * sin(0))',
    'calc(1s * cos(0))',
    'calc(1s * tan(0))',
    'calc(1s * sin(30deg))',
    'calc(1s * cos(45deg))',
    'calc(1s * tan(0.25turn))',
    'calc(1s * sin(1rad))',
    'calc(1s * sin(100grad))',
    'calc(1s * sqrt(4))',
    'calc(1s * pow(2, 3))',
    'calc(1s * log(10))',
    'calc(1s * log(10, 2))',
    'calc(1s * exp(1))',
    'calc(1s * sign(50px))',
    'calc(1s * sign(-5s))',
    'calc(1s * sin(asin(0.5)))',
    'calc(1s * sin(acos(0.5)))',
    'calc(1s * sin(atan(1)))',
    'calc(1s * sin(atan2(1s, 2s)))',
    'abs(1s)',
    'calc(abs(-5s))',
    'hypot(3s, 4s)',
    'mod(10s, 3s)',
    'rem(10s, 3s)',
    'round(1s, 200ms)',
    'calc(1s * round(2))',
    'calc(1s + round(1s, 200ms))',
    'calc(2 * round(1s, 200ms))',
    'calc((1s + 2s) * 2)',
    'calc(1s * (2 + 3))',
    'calc(10s / 2)',
    'calc(1s * 2 + 3s)',
  ]) {
    test(`${value} is a validated time`, () => {
      assert.deepEqual(classifyTime(tokenizeValue(value).terms[0]), {
        isMath: true,
        dimension: 'time',
        isNonNegative: true,
      });
    });
  }
});

describe('Tokenizer boundary invariants', () => {
  test('aborts on unexpected closing delimiters at top level', () => {
    for (const value of ['1px solid red )', '10px ]', '} 10px']) {
      assert.equal(tokenizeValue(value).abort, true, value);
    }
  });

  test('handles empty or whitespace-only inputs without crashing', () => {
    for (const value of ['', '   ', '\t\n']) {
      const result = tokenizeValue(value);
      assert.equal(result.terms.length, 0);
      assert.equal(result.abort, false);
    }
  });

  test('splits consecutive and leading/trailing top-level slashes cleanly', () => {
    const parsed = tokenizeValue('10px / / 20px');
    assert.deepEqual(
      parsed.terms.map((term) => tokensText(term.tokens)),
      ['10px', '/', '/', '20px']
    );
  });

  test('preserves inner function whitespace and nested separators byte-for-byte', () => {
    const parsed = tokenizeValue('calc( 10px  +  20px ) rgb(0 0 0 / 50%)');
    assert.deepEqual(
      parsed.terms.map((term) => tokensText(term.tokens)),
      ['calc( 10px  +  20px )', 'rgb(0 0 0 / 50%)']
    );
  });
});

describe('Color classification', () => {
  test('accepts hashes, spec color functions, and non-reserved keywords', () => {
    for (const value of [
      '#fff',
      'red',
      'currentColor',
      'rgb(1 2 3)',
      'oklch(0.6 0.15 50)',
      'color-mix(in srgb, red, blue)',
    ]) {
      const term = tokenizeValue(value).terms[0];
      assert.equal(isColor(term, name(term)), true, value);
    }
  });

  for (const [label, value] of [
    ['a named color', 'transparent'],
    ['a system color', 'canvastext'],
    ['currentcolor', 'currentcolor'],
  ]) {
    test(`accepts ${label} as a color`, () => {
      const term = tokenizeValue(value).terms[0];
      assert.equal(isColor(term, name(term)), true, value);
    });
  }

  for (const value of ['#ggg', '#12345']) {
    test(`rejects ${value} as a color, since it is not hex color digits`, () => {
      const term = tokenizeValue(value).terms[0];
      assert.equal(isColor(term, name(term)), false, value);
    });
  }

  test('rejects reserved, prefixed, unknown, and non-color functions', () => {
    for (const value of [
      'foo',
      'none',
      'auto',
      'inherit',
      'revert-rule',
      '-webkit-rgb(1, 2, 3)',
      'linear-gradient(red, blue)',
      'paint(foo)',
      'url(a.png)',
    ]) {
      const term = tokenizeValue(value).terms[0];
      assert.equal(isColor(term, name(term)), false, value);
    }
  });
});
