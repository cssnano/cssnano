import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import postcss from 'postcss';
import { TokenType } from '@csstools/css-tokenizer';
import advancedPreset from '#presets/advanced';
import defaultPreset from '#presets/default';
import cssnano from '../../src/index.js';
import calc from '../../src/plugins/postcss-calc/index.js';
import { tokens } from '../../src/utils/value.js';
import { ValueBuffer } from '../../src/values/valueBuffer.js';
import { random } from '../../../../util/fuzzRng.js';
import { oneStagePlugin } from '../../../../util/testHelpers.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */

const seed = 20261228;
const count = 4000;

/** @type {string[]} */
const joined = [];
let edits = 0;

/** @param {readonly CSSToken[]} list */
const spelling = (list) =>
  JSON.stringify(list.map((token) => [token[0], token[1]]));

/** Every method that edits the buffer is named `replace…`. */
const prototype = /** @type {Record<string, Function>} */ (
  /** @type {unknown} */ (ValueBuffer.prototype)
);
const originals = Object.getOwnPropertyNames(prototype)
  .filter((method) => method.startsWith('replace'))
  .map((method) => [method, prototype[method]]);
for (const [method, original] of /** @type {[string, Function][]} */ (
  originals
)) {
  /** @this {ValueBuffer} @param {unknown[]} args */
  prototype[method] = function (...args) {
    original.apply(this, args);
    edits++;
    const list = this.tokens();
    // The buffer's mode shows in its tokens: only `unicode-range` has ranges.
    const mode = list.some((token) => token[0] === TokenType.UnicodeRange)
      ? { unicodeRangesAllowed: true }
      : undefined;
    if (spelling(tokens(this.text(), mode)) !== spelling(list)) {
      joined.push(this.text());
    }
  };
}
after(() => {
  for (const [method, original] of /** @type {[string, Function][]} */ (
    originals
  )) {
    prototype[method] = original;
  }
});

const atoms = [
  ['0', '1', '-1', '+.5', '0.50', '1e3', '0px', '-0.0em', '16px', '1000ms'],
  ['0%', '100%', '50%', '.25turn', '90deg', '#f00', '#ffffff', '#c0c0c0'],
  ['red', 'black', 'transparent', 'solid', 'none', 'initial', 'inherit'],
  ['auto', 'normal', 'bold', 'left', 'center', 'top', 'bottom', 'right'],
  ['repeat', 'no-repeat', 'ease', 'linear', 'step-start', 'infinite'],
  ['block', 'flow', 'inline', 'flex', 'serif', 'e', 'x', '-x', '--y'],
  ['"a"', "'Foo Bar'", '""', 'url("a.png")', 'url( b.png )', '\\9'],
  ['\\31 a', 'U+0000-00FF', 'U+0100-01FF', '/', ',', '+', '-', '*'],
  ['ro\\77', '1p\\78'],
  ['/*c*/', '!ie', '%', '.', '#', '>'],
].flat();

/**
 * A position is rewritten only when it holds one or two terms, too rare a draw
 * from all the atoms for a keyword to touch a neighbour.
 */
const positionAtoms = [
  'left',
  'center',
  'top',
  '0%',
  '1px',
  '+',
  '-',
  '%',
  '.',
];

/** Functions with the arguments that make their plugins rewrite them. */
const functions = [
  ['rgb', ['255,0,0', '0 0 0/50%']],
  ['hsl', ['0,100%,50%']],
  ['calc', ['1px + 1px', '2 * 3', '1px - 1px', '100% - 0px']],
  ['cubic-bezier', ['.25,.1,.25,1', '0,0,1,1']],
  ['steps', ['1,start', '4,end']],
  ['translate3d', ['0,0,0', '0,0,1px']],
  ['scale', ['1,1', '2,2']],
  ['rotate3d', ['0,0,1,90deg']],
  [
    'linear-gradient',
    [
      'to bottom,red 0%,blue 100%',
      '180deg,#f00,#00f',
      // Positions that touch what follows them.
      'red 10%,blue 5%5px',
      'red 10%,blue 5%.5px',
      'red 10%,blue 5%px',
      'red 10%,blue 5%e3',
      'red 10%,blue 5%-5%',
    ],
  ],
  ['radial-gradient', ['circle at center,red 0%,red 50%,blue 50%']],
  ['var', ['--a', '--a,1px']],
  ['min', ['1px,2px']],
];

const separators = ['', '', ' ', ' ', '  ', ',', ' , ', '/'];

const properties = [
  'animation',
  'animation-name',
  'animation-timing-function',
  'background',
  'background-image',
  'background-position',
  'background-repeat',
  'border',
  'border-color',
  'box-shadow',
  'color',
  'columns',
  'content',
  'counter-reset',
  'display',
  'flex',
  'flex-flow',
  'font',
  'font-family',
  'font-weight',
  'grid-area',
  'grid-template',
  'list-style',
  'margin',
  'min-width',
  'outline',
  'transform',
  'transition',
  'unicode-range',
  'width',
  'will-change',
  '--x',
];

const rng = random(seed);

/**
 * @param {number} depth
 * @return {string}
 */
function piece(depth) {
  if (!rng.chance(0.3)) return rng.pick(atoms);
  const [name, samples] = rng.pick(functions);
  const args =
    depth < 2 && rng.chance(0.3) ? join(depth + 1) : rng.pick(samples);
  return `${name}(${args})`;
}

/**
 * @param {number} depth
 * @return {string}
 */
function join(depth) {
  let value = piece(depth);
  for (let extra = rng.int(5); extra > 0; extra--) {
    value += rng.pick(separators) + piece(depth);
  }
  return value;
}

/** @param {string} css */
function parses(css) {
  try {
    postcss.parse(css);
    return true;
  } catch {
    return false;
  }
}

const positions = () => {
  let value = rng.pick(positionAtoms);
  for (let extra = 1 + rng.int(2); extra > 0; extra--) {
    value += rng.pick(separators) + rng.pick(positionAtoms);
  }
  return `a{background-position:${value}}`;
};

// Pieces can join into an unclosed comment, such as `/` before `*`.
const stylesheets = [
  ...Array.from(
    { length: count },
    () => `a{${rng.pick(properties)}:${join(0)}}`
  ),
  ...Array.from({ length: count / 4 }, positions),
].filter(parses);

const processors = {
  'the default preset': postcss([cssnano({ preset: defaultPreset })]),
  'the advanced preset': postcss([cssnano({ preset: advancedPreset })]),
  'calc with unwrapSingleValue': postcss([
    oneStagePlugin(calc)({ unwrapSingleValue: true }),
  ]),
};

for (const [name, processor] of Object.entries(processors)) {
  test(`${name} leaves tokens apart after every edit of generated values`, async () => {
    edits = 0;
    /** @type {{css: string, text: string}[]} */
    const failures = [];
    for (const css of stylesheets) {
      joined.length = 0;
      await processor.process(css, { from: undefined });
      for (const text of joined) failures.push({ css, text });
    }
    assert.notEqual(edits, 0);
    assert.deepEqual(failures.slice(0, 20), [], `${failures.length} failures`);
  });
}
