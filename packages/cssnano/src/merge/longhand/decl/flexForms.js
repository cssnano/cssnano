import cssnanoUtils from '#utils';
import { isCssWideKeyword } from '../isCssWideKeyword.js';
import { isLengthValue, parseDimension } from '../lengthGrammar.js';
import { componentPairText, componentsText } from '../writeComponents.js';
import {
  componentTokens,
  family,
  singleComponent,
} from './pairFamilyBuilders.js';

/** @import {PairFamily, Parser} from './pairForms.js'; */
/** @import {CSSToken} from '@csstools/css-tokenizer'; */

const { asciiLowerCase, TokenType, trimCSSWhitespace } = cssnanoUtils;

const basisKeywords = new Set([
  'auto',
  'content',
  'min-content',
  'max-content',
  'fit-content',
]);

/**
 * @param {CSSToken} token
 * @return {boolean} whether the token is a `<flex-grow>` or `<flex-shrink>`
 */
function isFactor(token) {
  return token[0] === TokenType.Number && token[4].value >= 0;
}

/**
 * A unitless zero is a valid `flex-basis` length, so it counts here.
 *
 * @param {CSSToken} token
 * @return {boolean} whether the token is a `<flex-basis>`
 */
function isBasis(token) {
  if (token[0] === TokenType.Ident) {
    return basisKeywords.has(asciiLowerCase(token[4].value));
  }
  const dimension = parseDimension(asciiLowerCase(token[1]));
  return (
    dimension !== undefined &&
    isLengthValue(dimension.number, dimension.unit, true, true)
  );
}

/**
 * A longhand of one token. A function is not compared: `calc(2)` is a factor,
 * where `1 1 calc(2)` is not a valid shorthand.
 *
 * @param {(token: CSSToken) => boolean} is
 * @return {Parser}
 */
function longhand(is) {
  return (decl) => {
    const trimmed = trimCSSWhitespace(decl.value);
    if (isCssWideKeyword(trimmed)) return trimmed;
    const tokens = singleComponent(decl)?.tokens;
    return tokens?.length === 1 && is(tokens[0]) ? trimmed : null;
  };
}

/**
 * `[<grow> <shrink>?] || <basis>`, so a basis comes first or last. A third
 * number would be a unitless zero basis, which IE 11 ignores.
 *
 * @param {import('../blockDeclarations.js').DeclarationItem} decl
 * @return {(string | undefined)[] | null} grow, shrink and basis, undefined
 *   where omitted
 */
function readFlex(decl) {
  const tokens = componentTokens(decl);
  if (tokens === undefined || tokens.length > 3) return null;
  const factors = [];
  let basis;
  for (const [index, token] of tokens.entries()) {
    if (isFactor(token) && factors.length < 2) {
      factors.push(token[1]);
    } else if (
      basis === undefined &&
      token[0] !== TokenType.Number &&
      (index === 0 || index === tokens.length - 1) &&
      isBasis(token)
    ) {
      basis = token[1];
    } else {
      return null;
    }
  }
  return [factors[0], factors[1], basis];
}

/**
 * The shortest form that keeps the basis as given: an omitted basis is `0` or
 * `0%`, depending on the specification version and browser, so none is added
 * or removed. An omitted factor is 1.
 *
 * @param {(string | undefined)[]} values - grow, shrink, basis
 * @return {string}
 */
function emitFlex([grow = '1', shrink = '1', basis]) {
  const unitShrink = Number(shrink) === 1;
  if (basis === undefined) {
    return unitShrink ? grow : componentPairText(grow, shrink);
  }
  if (
    Number(grow) === 0 &&
    Number(shrink) === 0 &&
    asciiLowerCase(basis) === 'auto'
  ) {
    return 'none';
  }
  // IE 11 ignores a unitless zero basis in the shorthand.
  const length = Number(basis) === 0 ? '0px' : basis;
  if (!unitShrink) return componentsText([grow, shrink, length]);
  return Number(grow) === 1 ? length : componentPairText(grow, length);
}

/**
 * An older browser drops only `flex-basis` for a keyword such as `content`,
 * but would drop the whole shorthand, so every target must parse it there. An
 * escaped keyword names no known feature, so it does not merge.
 *
 * @param {string[]} values
 * @return {string[]}
 */
function flexFeatures([, , basis]) {
  const name = asciiLowerCase(basis);
  return name === 'auto' ||
    isCssWideKeyword(basis) ||
    parseDimension(name) !== undefined
    ? []
    : [`keyword:flex-${name}`];
}

/** @type {PairFamily} */
export const flexFamily = family(
  'flex',
  ['flex-grow', 'flex-shrink', 'flex-basis'],
  {
    // IE's names for the longhands, seen with their vendor prefix.
    aliases: ['flex-positive', 'flex-negative', 'flex-preferred-size'],
    parseValue: [longhand(isFactor), longhand(isFactor), longhand(isBasis)],
    initials: ['0', '1', 'auto'],
    read: readFlex,
    emit: emitFlex,
    requires: flexFeatures,
    supportKey: null,
  }
);
