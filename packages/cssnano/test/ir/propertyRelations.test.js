import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isConflictingProp } from '../../script/ir/lib/propertyRelations.js';

// A subset of these shorthand/longhand relations is also spot-checked in
// script/ir/lib/webrefProperties.js's validate(), which runs at data-acquire
// time rather than test time. Keep both in sync.
/** @type {[string, string, boolean][]} */
const cases = [
  // Same property, however spelled
  ['color', 'color', true],
  ['COLOR', 'color', true],
  ['CoLoR', 'color', true],
  // Not a known spelling, so the data cannot rule out a conflict
  ['coloſ', 'color', true],
  ['-webkit-transform', 'transform', true],
  ['-webkit-background-clip', 'background', true],
  // Prefixed spellings webref lists as known in their own right, with no
  // `legacyAliasOf` back to the unprefixed property
  ['-webkit-user-select', 'user-select', true],
  // Shorthands and the longhands they set
  ['font', 'line-height', true],
  ['font', 'font-weight', true],
  ['border-bottom', 'border-color', true],
  ['border', 'border-top-style', true],
  ['gap', 'row-gap', true],
  ['inset', 'top', true],
  ['columns', 'column-count', true],
  ['flex-flow', 'flex-wrap', true],
  ['grid-area', 'grid-row', true],
  ['white-space', 'text-wrap', true],
  ['place-content', 'align-content', true],
  ['place-items', 'justify-items', true],
  // CSS 2 spellings that set a fragmentation property
  ['page-break-after', 'break-after', true],
  ['page-break-before', 'break-before', true],
  ['page-break-inside', 'break-inside', true],
  ['page-break-after', 'break-before', false],
  // Shorthands that reset a longhand they cannot set
  ['border', 'border-image-source', true],
  ['font', 'font-feature-settings', true],
  ['columns', 'column-wrap', true],
  ['background', 'background-blend-mode', true],
  // Independent properties in the same family
  ['font-family', 'font-feature-settings', false],
  ['border', 'border-radius', false],
  ['border', 'border-collapse', false],
  ['border-top-width', 'border-bottom-width', false],
  ['flex', 'flex-direction', false],
  ['animation', 'animation-composition', false],
  ['place-items', 'align-content', false],
  ['color', 'color-scheme', false],
  // Unrelated properties
  ['place-items', 'appearance', false],
  ['font', 'border', false],
  // Logical and physical properties can be the same side
  ['margin-inline-start', 'margin-top', true],
  ['inset-inline-start', 'left', true],
  ['width', 'inline-size', true],
  // Firefox 41 to 62 spelled the flow-relative insets `offset-*`, so they set
  // the same side as their `inset-*` counterparts
  ['offset-block-start', 'inset-block-start', true],
  ['offset-inline-end', 'inset-inline-end', true],
  ['offset-block-start', 'inset', true],
  ['offset-block-start', 'top', true],
  ['offset-block-start', 'offset-inline-start', false],
  ['offset-block-start', 'inset-inline-start', false],
  ['offset-block-start', 'offset-path', false],
  // CSS Motion Path defines `offset-*` as a motion path, not an inset, so an
  // `offset-*` name that aliases an inset cannot conflict with the path longhands
  ['offset-inline-end', 'offset-rotate', false],
  // CSS Box Alignment defines `place-*` as alignment shorthands, not insets
  ['offset-block-end', 'place-content', false],
  ['offset-inline-start', 'place-self', false],
  // CSS Spatial defines these as legacy name aliases of the physical insets
  ['inset-top', 'top', true],
  ['inset-right', 'right', true],
  ['inset-bottom', 'bottom', true],
  ['inset-left', 'left', true],
  ['inset-left', 'inset', true],
  ['inset-left', 'inset-inline-start', true],
  ['inset-left', 'top', false],
  ['inset-left', 'inset-right', false],
  // CSS Spatial adds z-axis longhands to these shorthands
  ['inset', 'inset-back', true],
  ['inset', 'inset-front', true],
  ['place-items', 'z-align-items', true],
  ['place-self', 'z-align-self', true],
  // Longhands webref does not list for these shorthands
  ['event-trigger', 'event-trigger-name', true],
  ['event-trigger', 'event-trigger-source', true],
  ['text-box', 'text-box-trim', true],
  ['text-box', 'text-box-edge', true],
  ['view-timeline', 'view-timeline-inset', true],
  ['white-space', 'white-space-trim', true],
  ['text-box-trim', 'text-box-edge', false],
  ['margin-inline-start', 'margin-block-start', false],
  ['margin', 'margin-inline-start', true],
  // `all` resets everything but these two
  ['all', 'color', true],
  ['all', 'direction', false],
  ['all', 'unicode-bidi', false],
  ['color', 'all', true],
  // Custom properties are only ever set by themselves
  ['--a', '--b', false],
  ['--a', '--a', true],
  ['--Foo', '--foo', false],
  ['--color', 'color', false],
  ['all', '--a', false],
  // A vendor extension we have no data for conflicts with every other write
  ['-moz-osx-font-smoothing', 'font-family', true],
  ['-ms-flex', 'flex-grow', true],
  ['-o-tab-size', 'tab-size', true],
];

for (const [propA, propB, expected] of cases) {
  test(`isConflictingProp(${propA}, ${propB}) is ${expected}`, () => {
    assert.strictEqual(isConflictingProp(propA, propB), expected);
    assert.strictEqual(
      isConflictingProp(propB, propA),
      expected,
      'the relation should be symmetric'
    );
  });
}

test('property names are not looked up on Object.prototype', () => {
  // Not a known property, so it conflicts with every other write.
  for (const prop of ['constructor', 'toString', 'hasOwnProperty']) {
    assert.strictEqual(isConflictingProp(prop, 'color'), true);
    assert.strictEqual(isConflictingProp(prop, prop), true);
  }
});

// A vendor extension no spec describes conflicts with every other property,
// since the data cannot show that a move past it is safe.
for (const [propA, propB, expected] of [
  ['-webkit-box-orient', '-webkit-box-direction', true],
  ['-webkit-box-direction', '-webkit-box-orient', true],
  ['-ms-flex-pack', '-ms-flex-align', true],
  ['-webkit-box-direction', '-webkit-box', true],
  ['-webkit-box-direction', 'color', true],
  ['color', '-webkit-box-direction', true],
  ['-moz-place-content', 'align-content', true],
]) {
  test(`isConflictingProp(${propA}, ${propB}) is ${expected} without data`, () => {
    assert.strictEqual(isConflictingProp(propA, propB), expected);
  });
}
