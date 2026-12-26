import { describe, test } from 'node:test';
import {
  processCSSFactory,
  withTargets,
} from '../../../../../util/testHelpers.js';
import propertyGroups from '../../../script/ir/lib/propertyGroups.json' with { type: 'json' };
import { alignmentFamilies } from '../../../src/merge/longhand/decl/alignmentForms.js';
import { boxGroups } from '../../../src/merge/longhand/decl/boxGroups.js';
import { columnProperties } from '../../../src/merge/longhand/decl/columnsValue.js';
import { pairFamilies } from '../../../src/merge/longhand/decl/pairForms.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeLonghand']);

const { passthroughCSS, processCSS } = processCSSFactory([
  plugin(withTargets('chrome 140')),
]);

const merged = [
  { shorthand: 'columns', longhands: columnProperties },
  ...pairFamilies,
  ...boxGroups.flatMap(({ physical, flow }) => [physical, ...flow]),
  ...Object.values(alignmentFamilies).map(({ shorthand, slots }) => ({
    shorthand,
    longhands: [...slots.keys()],
  })),
];

const leaves = (name) => propertyGroups.shorthands[name] ?? [name];

// webref decides what each shorthand writes, so a release that adds a reset is
// covered without naming it here.
describe('a merged shorthand resets no property that the stylesheet declares', () => {
  for (const { shorthand, longhands } of merged) {
    const own = new Set(longhands.flatMap(leaves));
    const css = longhands.map((longhand) => `${longhand}:inherit`).join(';');

    for (const property of leaves(shorthand)) {
      if (own.has(property)) continue;
      test(
        `${shorthand} is not written beside ${property}`,
        passthroughCSS(`.a{${property}:inherit}.b{${css}}`)
      );
    }
  }
});

// `var()` and `inherit` can give a shorthand any of the values it resets.
describe('a shorthand value that can set what the shorthand resets keeps the longhands apart', () => {
  for (const { shorthand, longhands } of merged) {
    const own = new Set(longhands.flatMap(leaves));
    if (leaves(shorthand).every((property) => own.has(property))) continue;
    const css = longhands.map((longhand) => `${longhand}:inherit`).join(';');

    // Without this, a passthrough below could pass for input that never merges.
    test(
      `${shorthand} is written with nothing beside its longhands`,
      processCSS(`.b{${css}}`, `.b{${shorthand}:inherit}`)
    );

    for (const beside of [
      `${shorthand}:var(--x)`,
      `${shorthand}:inherit`,
      'all:var(--x)',
      'all:inherit',
    ]) {
      test(
        `${shorthand} is not written beside ${beside}`,
        passthroughCSS(`.a{${beside}}.b{${css}}`)
      );
    }
  }
});
