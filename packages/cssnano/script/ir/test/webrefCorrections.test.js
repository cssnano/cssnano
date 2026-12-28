import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  correctProperties,
  referencedLonghands,
} from '../lib/webrefCorrections.js';

const upstream = [
  {
    name: 'columns',
    longhands: ['column-width', 'column-count', 'column-height'],
  },
  { name: 'inset-top', longhands: ['top'] },
  { name: 'inset-right', longhands: ['top'] },
  { name: 'inset-bottom', longhands: ['top'] },
  { name: 'inset-left', longhands: ['top'] },
  { name: 'page-break-after' },
  { name: 'page-break-before' },
  { name: 'page-break-inside' },
];

test('correctProperties leaves a property without a known error as it is', () => {
  const color = { name: 'color' };
  assert.strictEqual(correctProperties([...upstream, color]).at(-1), color);
});

test('correctProperties rejects an alias that webref has fixed', () => {
  const fixed = upstream.map((property) =>
    property.name === 'inset-left'
      ? { name: 'inset-left', legacyAliasOf: 'left' }
      : property
  );
  assert.throws(() => correctProperties(fixed), /webref changed inset-left;/v);
});

test('correctProperties records that columns resets column-wrap', () => {
  assert.deepStrictEqual(correctProperties(upstream)[0].resetLonghands, [
    'column-wrap',
  ]);
});

test('correctProperties rejects a shorthand whose resets webref has completed', () => {
  const fixed = upstream.map((property) =>
    property.name === 'columns'
      ? { ...property, resetLonghands: ['column-wrap'] }
      : property
  );
  assert.throws(() => correctProperties(fixed), /webref changed columns;/v);
});

test('correctProperties adds the longhands a shorthand only names in its grammar', () => {
  const properties = [
    ...upstream,
    {
      name: 'text-box',
      syntax: "<'text-box-trim'> || <'text-box-edge'>",
    },
    { name: 'text-box-trim' },
    { name: 'text-box-edge' },
  ];
  assert.deepStrictEqual(
    correctProperties(properties).find(({ name }) => name === 'text-box')
      ?.longhands,
    ['text-box-trim', 'text-box-edge']
  );
});

/**
 * @param {object[]} properties
 * @return {[string, string[]][]}
 */
const derived = (properties) => [...referencedLonghands(properties)];

describe('referencedLonghands', () => {
  test('adds a reference of a shorthand that lists longhands', () => {
    assert.deepStrictEqual(
      derived([
        {
          name: 'place-items',
          syntax: "<'z-align-items'>",
          longhands: ['align-items'],
        },
        { name: 'align-items' },
        { name: 'z-align-items' },
      ]),
      [['place-items', ['z-align-items']]]
    );
  });

  test('leaves out a longhand that webref already lists', () => {
    assert.deepStrictEqual(
      derived([
        {
          name: 'place-items',
          syntax: "<'z-align-items'>",
          longhands: ['z-align-items'],
        },
        { name: 'z-align-items' },
      ]),
      []
    );
  });

  test('leaves out a reference to a shorthand', () => {
    assert.deepStrictEqual(
      derived([
        { name: 'a', syntax: "<'b'>", longhands: ['c'] },
        { name: 'b', longhands: ['d'] },
        { name: 'c' },
        { name: 'd' },
      ]),
      []
    );
  });

  test('leaves out a longhand that another shorthand writes', () => {
    assert.deepStrictEqual(
      derived([
        { name: 'a', syntax: "<'b'>", longhands: ['c'] },
        { name: 'b' },
        { name: 'c' },
        { name: 'other', resetLonghands: ['b'] },
      ]),
      []
    );
  });

  test('leaves out a longhand of a logical group the shorthand writes to', () => {
    assert.deepStrictEqual(
      derived([
        {
          name: 'margin',
          syntax: "<'margin-block-start'>",
          longhands: ['margin-top'],
        },
        { name: 'margin-top', logicalPropertyGroup: 'margin' },
        { name: 'margin-block-start', logicalPropertyGroup: 'margin' },
      ]),
      []
    );
  });

  test('leaves out the only reference of a property that lists no longhand', () => {
    assert.deepStrictEqual(
      derived([{ name: 'a', syntax: "<'b'>{1,2}" }, { name: 'b' }]),
      []
    );
  });
});
