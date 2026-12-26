import { test } from 'node:test';
import assert from 'node:assert/strict';
import { correctProperties } from '../lib/webrefCorrections.js';

const upstream = [
  {
    name: 'columns',
    longhands: ['column-width', 'column-count', 'column-height'],
  },
  { name: 'event-trigger' },
  { name: 'inset-top', longhands: ['top'] },
  { name: 'inset-right', longhands: ['top'] },
  { name: 'inset-bottom', longhands: ['top'] },
  { name: 'inset-left', longhands: ['top'] },
  { name: 'inset', longhands: ['top', 'right', 'bottom', 'left'] },
  { name: 'place-items', longhands: ['align-items', 'justify-items'] },
  { name: 'place-self', longhands: ['align-self', 'justify-self'] },
  { name: 'text-box' },
  {
    name: 'view-timeline',
    longhands: ['view-timeline-name', 'view-timeline-axis'],
  },
  {
    name: 'white-space',
    longhands: ['white-space-collapse', 'text-wrap-mode'],
  },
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

test('correctProperties rejects a shorthand whose longhands webref has completed', () => {
  const fixed = upstream.map((property) =>
    property.name === 'place-self'
      ? { ...property, longhands: [...property.longhands, 'z-align-self'] }
      : property
  );
  assert.throws(() => correctProperties(fixed), /webref changed place-self;/v);
});

test('correctProperties adds the longhands of a shorthand webref lists without any', () => {
  const corrected = correctProperties(upstream);
  assert.deepStrictEqual(
    corrected.find(({ name }) => name === 'text-box')?.longhands,
    ['text-box-trim', 'text-box-edge']
  );
});

test('correctProperties rejects a shorthand whose resets webref has completed', () => {
  const fixed = upstream.map((property) =>
    property.name === 'columns'
      ? { ...property, resetLonghands: ['column-wrap'] }
      : property
  );
  assert.throws(() => correctProperties(fixed), /webref changed columns;/v);
});
