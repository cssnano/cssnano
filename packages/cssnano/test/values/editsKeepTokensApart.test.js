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
import { oneStagePlugin } from '../../../../util/testHelpers.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */

let edits = 0;
/** @type {{method: string, text: string}[]} */
const joined = [];

/** @param {readonly CSSToken[]} list */
const spelling = (list) => list.map((token) => [token[0], token[1]]);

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
    const reread = tokens(this.text(), mode);
    if (JSON.stringify(spelling(reread)) !== JSON.stringify(spelling(list))) {
      joined.push({ method, text: this.text() });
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

const values = [
  'solid#f00',
  'rgb(255,0,0)#c0c0c0',
  '#c0c0c0 rgb(255,0,0)solid',
  'cubic-bezier(.25,.1,.25,1)1s',
  '1s cubic-bezier(0,0,1,1)color',
  'steps(1,start)1s',
  'calc(1px + 1px)auto',
  'auto calc(1px + 1px)',
  '"a""b"',
  '"Foo Bar"serif',
  'url("a.png")red',
  'url("a.png")left top no-repeat repeat',
  'linear-gradient(to bottom,red 0%,blue 100%)red',
  'translate3d(0,0,0)scale(1,1)',
  '1px \\9',
  '0.50px#fff',
  'U+0000-00FF,U+0100-01FF',
  'wrap ro\\77',
  'red solid 1p\\78',
];

const properties = [
  'animation',
  'background',
  'background-position',
  'background-repeat',
  'border',
  'box-shadow',
  'content',
  'display',
  'flex-flow',
  'font',
  'font-family',
  'margin',
  'min-width',
  'outline',
  'transform',
  'transition',
  'unicode-range',
  'width',
  '--x',
];

const selectors = [
  'a:not(.b)c',
  '[data-a="b"]c',
  'a[href="x"]>b~c+d',
  '*|a:nth-child(2n + 1)b',
  '.b::before,.a:is(.c)d',
  '#a.b[c="d" i]e',
  '[data-a="b"].c',
  '[c="d" i].e',
  'a:nth-child(2n + 1).b',
  '.b::before,.a:not(.c , .d)',
];

const preludes = [
  '@media screen and (min-width:100px)and (max-width:200px)',
  '@media (min-width:calc(1px + 1px))and (orientation:portrait),print',
  '@media all and (aspect-ratio:32 / 18)',
  '@supports (display:grid)and (not (display:inline))',
  '@supports selector(a>b)or ((color:#ff0000))',
  '@media screen  and (min-width: 100px),print',
  '@supports ((display:grid))and (color:red)',
  '@supports (not ((display:grid)))',
];

const inputs = {
  values: values
    .flatMap((value) => properties.map((property) => `a{${property}:${value}}`))
    .join(''),
  selectors: selectors.map((selector) => `${selector}{color:red}`).join(''),
  preludes: preludes.map((prelude) => `${prelude}{a{color:red}}`).join(''),
};

const presets = {
  'the default preset': postcss([cssnano({ preset: defaultPreset })]),
  'the advanced preset': postcss([cssnano({ preset: advancedPreset })]),
};

/** Each processor with the kinds of text it edits. `calc` reads values only. */
const cases = [
  ...Object.entries(presets).flatMap(([name, processor]) =>
    Object.entries(inputs).map(([kind, css]) => ({
      name,
      processor,
      kind,
      css,
    }))
  ),
  {
    name: 'calc with unwrapSingleValue',
    processor: postcss([oneStagePlugin(calc)({ unwrapSingleValue: true })]),
    kind: 'values',
    css: inputs.values,
  },
];

for (const { name, processor, kind, css } of cases) {
  test(`${name} leaves tokens apart after every edit of ${kind}`, async () => {
    edits = 0;
    joined.length = 0;
    await processor.process(css, { from: undefined });
    assert.notEqual(edits, 0);
    assert.deepEqual(joined, []);
  });
}
