import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import postcss from 'postcss';
import { withTargets } from '../../../../../util/testHelpers.js';
import propertyGroups from '../../../script/ir/lib/propertyGroups.json' with { type: 'json' };
import { initialValues } from '../../../src/ir/spec.js';
import { onlyTransform } from '../onlyTransform.js';

const processor = postcss([
  onlyTransform(['mergeLonghand'])(withTargets('chrome 140')),
]);

const { logicalGroups, shorthands } = propertyGroups;
const flowRelative = new Set(propertyGroups.flowRelative);

const leaves = (name) => shorthands[name] ?? [name];
const isWithin = (name, set) => leaves(name).every((leaf) => set.has(leaf));
const declare = (name) =>
  `${name}:${initialValues.get(leaves(name)[0]) ?? 'auto'}`;

/* Trying every subset doubles with each part, so a longer list only leaves out
 * one part at a time. */
const subsetLimit = 8;

function subsetsOf(parts) {
  if (parts.length > subsetLimit) {
    return parts.map((omitted) => parts.filter((part) => part !== omitted));
  }
  let subsets = [[]];
  for (const part of parts) {
    subsets = subsets.flatMap((subset) => [subset, [...subset, part]]);
  }
  return subsets.filter((subset) => subset.length > 0);
}

/**
 * Lists of declarations that may override a shorthand: its longhands, the
 * broadest shorthands inside it, or the flow-relative ones for the same sides.
 */
function coversOf(shorthand) {
  const own = new Set(leaves(shorthand));
  const narrower = Object.keys(shorthands).filter(
    (name) => isWithin(name, own) && leaves(name).length < own.size
  );
  const broadest = narrower.filter(
    (name) =>
      !narrower.some(
        (other) =>
          leaves(other).length > leaves(name).length &&
          isWithin(name, new Set(leaves(other)))
      )
  );
  const inBroadest = new Set(broadest.flatMap(leaves));

  const groups = new Set([...own].map((leaf) => logicalGroups[leaf]));
  const flowSides = new Set(
    [...flowRelative].filter((leaf) => groups.has(logicalGroups[leaf]))
  );
  const flowShorthands = Object.keys(shorthands).filter((name) =>
    isWithin(name, flowSides)
  );

  return [
    [...own],
    [...broadest, ...[...own].filter((leaf) => !inBroadest.has(leaf))],
    flowShorthands,
  ].flatMap(subsetsOf);
}

/** Whether a cover sets a longhand, under its own name or the other kind's. */
function maySet(cover, longhand) {
  const group = logicalGroups[longhand];
  return cover
    .flatMap(leaves)
    .some(
      (leaf) =>
        leaf === longhand ||
        (group !== undefined &&
          logicalGroups[leaf] === group &&
          flowRelative.has(leaf) !== flowRelative.has(longhand))
    );
}

/** The rules that set a longhand through the shorthand, but not once merged. */
function rulesLosing(longhand, shorthand, covers) {
  const rules = covers
    .filter((cover) => !maySet(cover, longhand))
    .map((cover) => [shorthand, ...cover].map(declare).join(';'));
  const css = `a{${declare(longhand)}}${rules.map((rule) => `b{${rule}}`).join('')}`;
  const [, ...merged] = processor.process(css, { from: undefined }).root.nodes;
  return rules.filter(
    (_, index) =>
      !merged[index].nodes.some(({ prop }) => leaves(prop).includes(longhand))
  );
}

// webref decides what each shorthand writes, so a release that adds a reset is
// covered without naming it here.
describe('a merge keeps every property that a rule sets only through a shorthand', () => {
  for (const shorthand of Object.keys(shorthands)) {
    const covers = coversOf(shorthand);
    test(shorthand, () => {
      assert.deepEqual(
        leaves(shorthand).flatMap((longhand) =>
          rulesLosing(longhand, shorthand, covers)
        ),
        []
      );
    });
  }
});
