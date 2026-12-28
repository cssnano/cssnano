import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
import minifyTrbl from '../../../src/merge/longhand/minifyTrbl.js';
import { minifyComponents } from '../../../src/merge/longhand/minifyWsc.js';
import { minifyPair } from '../../../src/merge/longhand/pairs.js';
import {
  componentPairText,
  componentsText,
} from '../../../src/merge/longhand/writeComponents.js';

const { processCSS } = processCSSFactory(onlyTransform(['mergeLonghand']));

for (const [name, write] of /** @type {const} */ ([
  ['componentsText', (first, second) => componentsText([first, second])],
  ['componentPairText', componentPairText],
])) {
  describe(name, () => {
    test('adds a second space after an open hex escape', () => {
      assert.equal(write('ro\\77', 'wrap'), 'ro\\77  wrap');
    });

    test('adds nothing after an escape that is already closed', () => {
      assert.equal(write('ro\\77 ', 'wrap'), 'ro\\77  wrap');
    });

    test('adds nothing after the last component', () => {
      assert.equal(write('wrap', 'ro\\77'), 'wrap ro\\77');
    });

    test('adds nothing after an escaped backslash followed by digits', () => {
      assert.equal(write('a\\\\77', 'wrap'), 'a\\\\77 wrap');
    });
  });
}

test(
  'keeps a column width that ends in a hex escape apart from the count',
  processCSS('a{column-width:10p\\78;column-count:2}', 'a{columns:10p\\78  2}')
);

test(
  'keeps corner radii that end in hex escapes apart',
  processCSS(
    'a{border-top-left-radius:1p\\78;border-top-right-radius:3px;border-bottom-right-radius:1p\\78;border-bottom-left-radius:3px}',
    'a{border-radius:1p\\78  3px}'
  )
);

test(
  'keeps the sides of a radius apart, and adds nothing before a slash',
  processCSS(
    'a{border-radius:1p\\78/2px;border-top-left-radius:3px}',
    'a{border-radius:3px 1p\\78  1p\\78/3px 2px 2px}'
  )
);

test('keeps four sides apart after a hex escape', () => {
  assert.equal(
    minifyTrbl(['1p\\78', '2px', '3px', '4px']),
    '1p\\78  2px 3px 4px'
  );
});

test('keeps a pair apart after a hex escape', () => {
  assert.equal(minifyPair(['1p\\78', '2px']), '1p\\78  2px');
});

test('keeps border components apart after a hex escape', () => {
  assert.equal(minifyComponents('1p\\78', 'solid', 'red'), '1p\\78  solid red');
});

test('writes four sides with no value as empty text', () => {
  assert.equal(minifyTrbl([]), '');
});
