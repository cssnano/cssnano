import { withoutVendorPrefix } from '../ir/vendorPrefix.js';
/**
 * The syntax a declaration value needs a browser to parse: functions, units,
 * keywords and notations that some browser lacks, spelled as features such
 * as `unit:dvh` that the support data names.
 */
import cssnanoUtils from '#utils';
import { colorFunctions } from '../ir/spec.js';
import { cssWideKeywords } from '../values/cssWideKeywords.js';
import { css2SystemColors, systemColors } from '../values/systemColors.js';
import {
  substitutionFunctions,
  trustedSupportFunctions,
} from '../ir/unresolved.js';

const { TokenType, asciiLowerCase, decoded, isAsciiDigit, mathFunctions } =
  cssnanoUtils;

/** @import {CSSToken} from '@csstools/css-tokenizer' */

/* Substitution functions prevent fallback detection because their values
 * are resolved at runtime, not statically analyzable. */
const unresolvableFunctions = substitutionFunctions;

/* rgb() and hsl() are so old that all user agents support them; an author
 * would not write a fallback for them. */
const originalColorFunctions = new Set(['rgb', 'hsl']);

/* CSS Color 3 introduced rgba() and hsla(). */
const colorLevel3Functions = new Set(['rgb', 'rgba', 'hsl', 'hsla']);

/* Ubiquitous functions like rgba() are so widely supported, Opera Mini
 * included, that authors rarely write fallbacks for them. Blocking merges for
 * these would refuse most stylesheets. calc() is not one: Opera Mini drops
 * it, so it blocks a merge unless every target parses it. */
const ubiquitousFunctions = colorLevel3Functions;

/**
 * Functions whose support determines whether a user agent accepts or rejects
 * the declaration; authors write fallbacks for these because browserlist
 * cannot determine support automatically.
 */
const conditionalSupportFunctions = colorFunctions
  .difference(originalColorFunctions)
  .union(trustedSupportFunctions);

/**
 * All functions that block a merge or clone: unresolvable functions and
 * conditionally-supported functions.
 */
const supportDependentFunctions = new Set([
  ...unresolvableFunctions,
  ...conditionalSupportFunctions,
]);

const EMPTY_SET = new Set();

/* Units that every browser back to `longstandingFloor` in targetSupport.js
 * parses: the browser-compat-data browsers, and Opera Mini per caniuse, which
 * lacks viewport units and `ch`. Anything else, including a unit no table
 * knows, counts as newer syntax, so an unknown unit keeps its fallback. */
export const longstandingUnits = new Set([
  'px',
  'em',
  'rem',
  'ex',
  'cm',
  'mm',
  'in',
  'pt',
  'pc',
  'deg',
  'rad',
  'grad',
  'turn',
  's',
  'ms',
]);

/* Functions that every browser back to that floor parses. Any other function
 * counts as newer syntax, because no data shows that every target parses it
 * and a browser drops a declaration it cannot parse whole. Unquoted `url()`
 * is a token of its own, so only the quoted form reaches this list. */
export const longstandingFunctions = new Set(['url', 'rgb', 'hsl']);

/* What every CSS browser parses, however far below that floor: the CSS 1
 * lengths, url() and rgb(). */
const universalUnits = new Set([
  'px',
  'em',
  'ex',
  'in',
  'cm',
  'mm',
  'pt',
  'pc',
]);
const universalFunctions = new Set(['url', 'rgb']);

/* Spellings of newer syntax in the support sets, besides function names. */
const functionFeature = 'function:';
const unitFeature = 'unit:';
const keywordFeature = 'keyword:';
const alphaHexFeature = 'hex-alpha';
/* CSS Color 4 lets rgb() and hsl() separate components with spaces, and take
 * `none`, which no support data covers, so it always keeps its fallback. */
const spaceSeparatedFeature = 'color:space-separated';
const noneFeature = 'color:none';
/* Division by a dimension, which older engines reject inside calc(). */
const typedDivisionFeature = 'typed-division';

/**
 * The longstanding syntax that a browser below the floor may lack. Every
 * target at or above the floor parses it, so the plugin grants it then.
 *
 * @type {ReadonlySet<string>}
 */
export const longstandingFeatures = new Set([
  ...longstandingUnits
    .difference(universalUnits)
    .values()
    .map((unit) => unitFeature + unit),
  ...longstandingFunctions
    .difference(universalFunctions)
    .values()
    .map((name) => functionFeature + name),
]);

/* The constants of CSS Values 4 math functions, by the feature each needs;
 * `-infinity` arrived with `infinity`. */
const mathConstants = new Map([
  ['e', 'keyword:e'],
  ['pi', 'keyword:pi'],
  ['infinity', 'keyword:infinity'],
  ['-infinity', 'keyword:infinity'],
  ['nan', 'keyword:nan'],
]);

const newerSystemColors = systemColors.difference(css2SystemColors);

/** CSS-wide keywords and system colors that older browsers reject. */
const newerKeywords = cssWideKeywords
  .difference(new Set(['inherit']))
  .union(newerSystemColors);

/* By the code of their first letter, to rule out most words at once. */
const newerColorsByInitial = Map.groupBy(newerSystemColors, (name) =>
  name.charCodeAt(0)
);

/**
 * Every feature but a ubiquitous function such as `rgba()`,
 * which stylesheets use without fallbacks.
 *
 * @param {string} feature
 * @return {boolean} whether a merged shorthand would be rejected by a browser
 * that lacks the feature, taking the other sides with it
 */
export function blocksMerge(feature) {
  return !ubiquitousFunctions.has(feature);
}

/**
 * A hyphen may also begin a unit (`1-foo`); counting it errs towards
 * tokenizing a value that turns out to need nothing.
 *
 * @param {number} code
 * @return {boolean} whether the code point can begin a dimension's unit
 */
function mayStartUnit(code) {
  return (
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122) ||
    code === 95 ||
    code === 45 ||
    code >= 128
  );
}

/* Spellings that begin every newer keyword; `revert` also begins
 * `revert-layer` and `revert-rule`. */
const keywordStems = ['initial', 'unset', 'revert'];

/**
 * @param {string} value
 * @param {number} index
 * @param {string} word - lowercase ASCII
 * @return {boolean} whether the word begins there, in any letter case
 */
function startsWithWord(value, index, word) {
  for (let offset = 0; offset < word.length; offset++) {
    const code = value.charCodeAt(index + offset);
    const lower = word.charCodeAt(offset);
    if (code !== lower && code !== lower - 32) return false;
  }
  return true;
}

/**
 * A CSS-wide keyword is valid only as the whole value, so only its start
 * needs checking.
 *
 * @param {string} value
 * @return {boolean} whether the value may be a newer keyword
 */
function mayBeNewerKeyword(value) {
  for (const stem of keywordStems) {
    if (startsWithWord(value, 0, stem)) return true;
  }
  return false;
}

/**
 * A color may be any component of a value, so each word is checked.
 *
 * @param {string} value
 * @param {number} index
 * @return {boolean} whether a newer system color may begin there
 */
function mayBeNewerColor(value, index) {
  const code = value.charCodeAt(index);
  const names =
    newerColorsByInitial.get(code) ?? newerColorsByInitial.get(code + 32);
  if (names === undefined) return false;
  if (index > 0 && mayStartUnit(value.charCodeAt(index - 1))) return false;
  for (const name of names) {
    if (startsWithWord(value, index, name)) return true;
  }
  return false;
}

/**
 * A cheap test that spares most values from tokenization: newer syntax needs
 * a function, a hash, a unit after a digit, an escape, or a newer keyword.
 *
 * @param {string} value
 * @return {boolean}
 */
function mayNeedSupport(value) {
  if (mayBeNewerKeyword(value)) return true;
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code === 40 || code === 35 || code === 92) return true;
    if (
      index > 0 &&
      mayStartUnit(code) &&
      isAsciiDigit(value.charCodeAt(index - 1))
    ) {
      return true;
    }
    if (mayBeNewerColor(value, index)) return true;
  }
  return false;
}

/**
 * @param {CSSToken} token
 * @param {Enclosing | undefined} enclosing - what directly holds the token
 * @return {string | undefined} the feature a browser needs to parse the token
 */
function featureOf(token, enclosing) {
  switch (token[0]) {
    case TokenType.Function: {
      const name = asciiLowerCase(decoded(token));
      if (supportDependentFunctions.has(name) || name.startsWith('-')) {
        return name;
      }
      return universalFunctions.has(name) ? undefined : functionFeature + name;
    }
    case TokenType.Dimension: {
      const unit = asciiLowerCase(
        /** @type {{ unit: string }} */ (token[4]).unit
      );
      return universalUnits.has(unit) ? undefined : unitFeature + unit;
    }
    case TokenType.Ident: {
      const name = asciiLowerCase(decoded(token));
      if (enclosing === 'math') return mathConstants.get(name);
      if (enclosing === 'color' && name === 'none') return noneFeature;
      return newerKeywords.has(name) ? keywordFeature + name : undefined;
    }
    case TokenType.Hash: {
      const { length } = decoded(token);
      return length === 4 || length === 8 ? alphaHexFeature : undefined;
    }
    default:
      return undefined;
  }
}

/**
 * A `color` is an rgb() or hsl() in which no comma was read yet: one that
 * closes without a comma separates its components with spaces.
 *
 * @typedef {'math' | 'color' | 'other'} Enclosing
 */

/**
 * @param {string} name - a function name in lowercase
 * @return {Enclosing}
 */
function enclosingOf(name) {
  if (colorLevel3Functions.has(name)) return 'color';
  return mathFunctions.has(withoutVendorPrefix(name)) ? 'math' : 'other';
}

/**
 * @param {import('../merge/longhand/blockDeclarations.js').DeclarationItem} decl
 * @return {Set<string>} the features a browser must support to parse the
 * declaration's value
 */
export function supportDependenciesOf(decl) {
  const value = decl.value;
  if (!mayNeedSupport(value)) {
    return EMPTY_SET;
  }

  /** @type {Set<string>} */
  const features = new Set();
  /* What each enclosing function or block is, innermost last. */
  /** @type {Enclosing[]} */
  const enclosing = [];
  let dividing = false;

  for (const token of decl.tokens) {
    const type = token[0];
    if (type === TokenType.Whitespace || type === TokenType.Comment) continue;
    const innermost = enclosing.at(-1);
    const inMath = innermost === 'math';
    // Only a number divides in every engine that parses calc().
    if (dividing && type !== TokenType.Number) {
      features.add(typedDivisionFeature);
    }
    dividing = inMath && type === TokenType.Delim && token[1] === '/';
    if (type === TokenType.Function) {
      enclosing.push(enclosingOf(asciiLowerCase(decoded(token))));
    } else if (type === TokenType.OpenParen) {
      enclosing.push(inMath ? 'math' : 'other');
    } else if (type === TokenType.Comma && innermost === 'color') {
      enclosing[enclosing.length - 1] = 'other';
    } else if (type === TokenType.CloseParen) {
      if (enclosing.pop() === 'color') features.add(spaceSeparatedFeature);
    }
    const feature = featureOf(token, innermost);
    if (feature !== undefined) features.add(feature);
  }

  return features;
}
