import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  processCSSFactory,
  withTargets,
} from '../../../../../util/testHelpers.js';
import preset from '../../../src/presets/default.js';
import { pairFamilies } from '../../../src/merge/longhand/decl/pairForms.js';

// Every family merges for these, `text-decoration` included.
const { processor } = processCSSFactory(
  preset(withTargets('chrome 150, firefox 150, safari 26.2'))
);

/**
 * @param {string[]} prefixes
 * @param {string[]} values - one for each of width, style and color
 * @return {string}
 */
function borderSides(prefixes, values) {
  return prefixes
    .flatMap((prefix) =>
      ['width', 'style', 'color'].map(
        (part, index) => `${prefix}-${part}:${values[index]}`
      )
    )
    .join(';');
}

const line = ['2px', 'dashed', 'red'];

/** @type {[string, string][]} shorthand, then longhands with no initial value */
const rows = [
  [
    'grid-area',
    'grid-row-start:1;grid-column-start:2;grid-row-end:3;grid-column-end:4',
  ],
  ['grid-row', 'grid-row-start:1;grid-row-end:3'],
  ['grid-column', 'grid-column-start:2;grid-column-end:4'],
  [
    'list-style',
    'list-style-type:square;list-style-position:inside;list-style-image:url(a.png)',
  ],
  ['text-emphasis', 'text-emphasis-style:sesame;text-emphasis-color:red'],
  [
    'text-decoration',
    'text-decoration-line:underline;text-decoration-style:wavy;text-decoration-color:red;text-decoration-thickness:2px',
  ],
  ['gap', 'row-gap:1px;column-gap:2px'],
  [
    'overscroll-behavior',
    'overscroll-behavior-x:contain;overscroll-behavior-y:none',
  ],
  ['flex-flow', 'flex-direction:column;flex-wrap:wrap'],
  ['flex', 'flex-grow:2;flex-shrink:3;flex-basis:10px'],
  ['column-rule', borderSides(['column-rule'], line)],
  ['row-rule', borderSides(['row-rule'], line)],
  ['outline', borderSides(['outline'], line)],
  [
    'border-block',
    borderSides(['border-block-start', 'border-block-end'], line),
  ],
  [
    'border-inline',
    borderSides(['border-inline-start', 'border-inline-end'], line),
  ],
  ['border-block-start', borderSides(['border-block-start'], line)],
  ['border-block-end', borderSides(['border-block-end'], line)],
  ['border-inline-start', borderSides(['border-inline-start'], line)],
  ['border-inline-end', borderSides(['border-inline-end'], line)],
  ['overflow', 'overflow-x:hidden;overflow-y:hidden'],
  [
    'margin',
    'margin-top:1px;margin-right:2px;margin-bottom:3px;margin-left:4px',
  ],
  [
    'padding',
    'padding-top:1px;padding-right:2px;padding-bottom:3px;padding-left:4px',
  ],
  ['inset', 'top:1px;right:2px;bottom:3px;left:4px'],
  [
    'scroll-margin',
    'scroll-margin-top:1px;scroll-margin-right:2px;scroll-margin-bottom:3px;scroll-margin-left:4px',
  ],
  [
    'scroll-padding',
    'scroll-padding-top:1px;scroll-padding-right:2px;scroll-padding-bottom:3px;scroll-padding-left:4px',
  ],
  [
    'border-radius',
    'border-top-left-radius:1px;border-top-right-radius:2px;border-bottom-right-radius:3px;border-bottom-left-radius:4px',
  ],
  ['columns', 'column-width:10em;column-count:2'],
  ['place-content', 'align-content:center;justify-content:end'],
  ['place-items', 'align-items:center;justify-items:end'],
  ['place-self', 'align-self:center;justify-self:end'],
];

describe('merged shorthand spelling', () => {
  test('has a row for every pair family', () => {
    const covered = new Set(rows.map(([shorthand]) => shorthand));
    assert.deepStrictEqual(
      pairFamilies.filter(({ shorthand }) => !covered.has(shorthand)),
      []
    );
  });

  for (const [shorthand, longhands] of rows) {
    test(`leaves the merged ${shorthand} unchanged on a second run`, async () => {
      const first = await processor(`a{${longhands}}`);
      assert.match(first.css, new RegExp(`^a\\{${shorthand}:[^;]*\\}$`, 'v'));
      const second = await processor(first.css);
      assert.strictEqual(second.css, first.css);
    });
  }
});
