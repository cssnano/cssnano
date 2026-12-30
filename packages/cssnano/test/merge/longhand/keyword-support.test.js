/**
 * A browser drops a shorthand whole for one keyword it does not know, where it
 * would have lost only that longhand. Every keyword that
 * @mdn/browser-compat-data records is checked against the newest release that
 * lacks it, so a missing support check fails here.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import postcss from 'postcss';
import browserslist from 'browserslist';
import bcd from '@mdn/browser-compat-data' with { type: 'json' };
import { pairFamilies } from '../../../src/merge/longhand/decl/pairForms.js';
import { compareVersions } from '../../../src/utils/versions.js';
import {
  browserslistNames,
  layoutMode,
  lookup,
  supportOf,
} from '../../../script/merge/longhand/lib/bcdSupport.js';
import { parsingSupportSince } from '../../../script/merge/longhand/lib/bcdPairSupport.js';
import { longstandingFloor } from '../../../src/merge/longhand/targetSupport.js';
import { onlyTransform } from '../onlyTransform.js';
import { withTargets } from '../../../../../util/testHelpers.js';
import { itemOf } from './helpers/declarationItems.js';

const plugin = onlyTransform(['mergeLonghand']);

const systemColorNames = Object.keys(
  bcd.css.types.color['system-color']
).filter((key) => key !== '__compat');

/* Keywords as old as their property, which the data dates later for one old
 * browser. */
const datedLate = new Set(['lower-latin', 'currentColor']);

/**
 * @param {string} path - dotted BCD path
 * @param {string} bcdName
 * @return {string | undefined} the first version that parses the entry
 */
function sinceOf(path, bcdName) {
  const support = supportOf(lookup(bcd, path))?.[bcdName];
  return support && parsingSupportSince(support);
}

/**
 * @param {string | undefined} a
 * @param {string | undefined} b
 * @return {string | undefined}
 */
function earlierOf(a, b) {
  if (a === undefined || b === undefined) return a ?? b;
  return compareVersions(a, b) < 0 ? a : b;
}

/**
 * IE is left out, since the data says it lacks keywords as old as
 * `outline-width: thin`.
 *
 * @param {string} longhand
 * @param {(bcdName: string) => string | undefined} valueSince
 * @return {string[]} for each browser, the newest release that parses the
 * longhand but not the value
 */
function targetsTooOld(longhand, valueSince) {
  const targets = [];
  for (const [bcdName, name] of browserslistNames) {
    const since = sinceOf(`css.properties.${longhand}`, bcdName);
    if (name === 'ie' || since === undefined) continue;
    const lacking = valueSince(bcdName);
    const floor = longstandingFloor[name] ?? '0';
    const newest = browserslist.data[name].released
      .filter((release) => {
        const version = release.split('-')[0];
        return (
          compareVersions(version, since) >= 0 &&
          compareVersions(version, floor) >= 0 &&
          (lacking === undefined || compareVersions(version, lacking) < 0)
        );
      })
      .toSorted((a, b) => compareVersions(a.split('-')[0], b.split('-')[0]))
      .at(-1);
    if (newest !== undefined) targets.push(`${name} ${newest}`);
  }
  return targets;
}

/**
 * @param {string} css
 * @param {string} target
 * @return {import('postcss').Root}
 */
function merge(css, target) {
  return /** @type {import('postcss').Root} */ (
    postcss([plugin(withTargets(target))]).process(css, { from: undefined })
      .root
  );
}

/**
 * @param {import('postcss').Root} root
 * @param {string} prop
 * @return {boolean}
 */
function declares(root, prop) {
  let found = false;
  root.walkDecls(prop, () => {
    found = true;
  });
  return found;
}

/**
 * @param {string} longhand
 * @return {[string, (bcdName: string) => string | undefined][]} each keyword
 * the data records for the longhand, as written, with its first version
 */
function keywordsOf(longhand) {
  const path = `css.properties.${longhand}`;
  /** @type {[string, (bcdName: string) => string | undefined][]} */
  const keywords = Object.keys(bcd.css.properties[longhand])
    .filter((key) => key !== '__compat' && layoutMode(key) === undefined)
    .map((key) => {
      const ownSince = (bcdName) => sinceOf(`${path}.${key}`, bcdName);
      if (longhand !== 'list-style-type') return [key, ownSince];
      if (key === 'string') return ['"x"', ownSince];
      // An engine with @counter-style takes any name.
      return [
        key,
        (bcdName) =>
          earlierOf(
            ownSince(bcdName),
            sinceOf('css.at-rules.counter-style', bcdName)
          ),
      ];
    });
  if (longhand.endsWith('-color')) {
    for (const name of systemColorNames) {
      keywords.push([
        name,
        (bcdName) => sinceOf(`css.types.color.system-color.${name}`, bcdName),
      ]);
    }
  }
  return keywords;
}

describe('a pair shorthand is not written for a target that lacks a keyword', () => {
  for (const family of pairFamilies) {
    const { shorthand, longhands, parseValue, initials } = family;
    test(`${shorthand} from ${longhands.join(', ')}`, () => {
      const failures = [];
      let accepted = 0;
      for (const [slot, longhand] of longhands.entries()) {
        for (const [value, valueSince] of keywordsOf(longhand)) {
          if (parseValue[slot](itemOf(`${longhand}:${value}`)) === null) {
            continue;
          }
          accepted++;
          // Whatever parses a property parses its initial value.
          if (value === initials[slot] || datedLate.has(value)) continue;
          // Something else in the shorthand must be at stake. Longhands of
          // one grammar beside others share the value, as `border-block` is
          // written only when both sides are equal.
          const oneGrammar = parseValue.every(
            (parse) => parse === parseValue[slot]
          );
          const css = longhands
            .map((name, index) =>
              index === slot ||
              (!oneGrammar && parseValue[index] === parseValue[slot])
                ? `${name}:${value}`
                : `${name}:${initials[index] ?? 'red'}`
            )
            .join(';');
          for (const target of targetsTooOld(longhand, valueSince)) {
            if (declares(merge(`a{${css}}`, target), shorthand)) {
              failures.push(`${longhand}:${value} for ${target}`);
            }
          }
        }
      }

      assert.notEqual(accepted, 0, 'the parsers accepted no value');
      assert.deepEqual(failures, []);
    });
  }
});

/**
 * Border has its own reducer, and only its colors gain new keywords.
 *
 * @return {[string, string][]} each system color with each target too old
 */
function newColorTargets() {
  return systemColorNames.flatMap((color) =>
    targetsTooOld('border-top-color', (bcdName) =>
      sinceOf(`css.types.color.system-color.${color}`, bcdName)
    ).map((target) => /** @type {[string, string]} */ ([color, target]))
  );
}

describe('border merging for a target that lacks a system color', () => {
  test('keeps the red fallback declared before the color', () => {
    const failures = [];
    for (const [color, target] of newColorTargets()) {
      for (const css of [
        `border:1px solid red;border:1px solid ${color}`,
        `border-top:1px solid red;border-top:1px solid ${color}`,
        `border-color:red;border-color:${color}`,
        `border-top-color:red;border-top-color:${color}`,
        `border-top-color:red;border-top:1px solid ${color}`,
      ]) {
        if (!merge(`a{${css}}`, target).toString().includes('red')) {
          failures.push(`${css} for ${target}`);
        }
      }
    }

    assert.deepEqual(failures, []);
  });

  test('does not write border-color from four sides, one with the color', () => {
    const failures = [];
    for (const [color, target] of newColorTargets()) {
      const css = `border-top-color:${color};border-right-color:red;border-bottom-color:red;border-left-color:red`;
      if (declares(merge(`a{${css}}`, target), 'border-color')) {
        failures.push(`${color} for ${target}`);
      }
    }

    assert.deepEqual(failures, []);
  });
});
