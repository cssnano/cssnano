import cssnanoUtils from '#utils';
import { isCssWideKeyword } from '../isCssWideKeyword.js';
import { isUnresolved } from '../../../ir/unresolved.js';
import { splitValue } from '../valueComponents.js';
import { componentsText } from '../writeComponents.js';

const { asciiLowerCase, tokens, trimCSSWhitespace } = cssnanoUtils;

/** @import {Parser, PairFamily} from './pairForms.js'; */

/**
 * @param {ReadonlySet<string>} keywords - lowercase
 * @return {Parser}
 */
export function keywordParser(keywords) {
  return (decl) => {
    const trimmed = trimCSSWhitespace(decl.value);
    const lower = asciiLowerCase(trimmed);
    return keywords.has(lower) || isCssWideKeyword(trimmed) ? trimmed : null;
  };
}

/**
 * The one component of a value, or undefined when a top-level comma, slash or
 * whitespace divides it. Brackets keep their contents together.
 *
 * @param {import('../blockDeclarations.js').DeclarationItem} decl
 * @return {import('../valueComponents.js').Component | undefined}
 */
export function singleComponent(decl) {
  const parts = splitValue(decl.value, '/', decl.tokens);
  if (parts?.length !== 1) return undefined;
  const [{ components }] = parts;
  return components.length === 1 ? components[0] : undefined;
}

/**
 * The tokens of a value whose top-level components each hold one token, or
 * undefined when a slash, comma or function divides or nests it.
 *
 * @param {import('../blockDeclarations.js').DeclarationItem} decl
 * @return {import('@csstools/css-tokenizer').CSSToken[] | undefined}
 */
export function componentTokens(decl) {
  const parts = splitValue(decl.value, '/', decl.tokens);
  if (parts?.length !== 1) return undefined;
  const [{ components }] = parts;
  if (components.some((component) => component.tokens.length !== 1)) {
    return undefined;
  }
  return components.map((component) => component.tokens[0]);
}

/**
 * @param {string} shorthand
 * @param {string[]} longhands
 * @param {Omit<PairFamily, 'shorthand' | 'longhands' | 'aliases' | 'supportKey'> & { aliases?: string[], supportKey?: string | null }} rest
 * @return {PairFamily}
 */
export function family(shorthand, longhands, rest) {
  const { aliases = [], supportKey = shorthand, ...behavior } = rest;
  return {
    shorthand,
    longhands,
    aliases: new Set(aliases),
    supportKey,
    ...behavior,
  };
}

/**
 * A family whose shorthand takes its components in any order, each at most
 * once. The reader gives each component to the first free longhand whose
 * grammar accepts it, and an omitted longhand its initial value.
 *
 * @param {string} shorthand
 * @param {string[]} longhands
 * @param {Parameters<typeof family>[2]} rest
 * @return {PairFamily}
 */
export function unorderedFamily(shorthand, longhands, rest) {
  const { parseValue, initials } = rest;
  return family(shorthand, longhands, {
    ...rest,
    read(decl) {
      const parts = splitValue(decl.value, undefined, decl.tokens);
      if (!parts) return null;
      const values = [...initials];
      /** @type {Set<number>} */
      const filled = new Set();
      for (const { raw } of parts[0].components) {
        if (isCssWideKeyword(raw)) return null;
        const component = { ...decl, value: raw, tokens: tokens(raw) };
        const slot = parseValue.findIndex(
          (parse, index) => !filled.has(index) && parse(component) !== null
        );
        if (slot === -1) return null;
        filled.add(slot);
        values[slot] = raw;
      }
      return values;
    },
  });
}

/**
 * A single component of the component's own type. A colour function such as
 * `rgb(0,0,0)` is one component. A substitution has no known type and a math
 * function is not compared, so both are left alone.
 *
 * @param {(text: string, tokens: import('@csstools/css-tokenizer').CSSToken[] | undefined, start: number, end: number) => boolean} is
 * @return {Parser}
 */
export function ruleComponent(is) {
  return (decl) => {
    const trimmed = trimCSSWhitespace(decl.value);
    if (isCssWideKeyword(trimmed)) return trimmed;
    const component = singleComponent(decl);
    if (
      !component ||
      isUnresolved(component.tokens, 0, component.tokens.length)
    )
      return null;
    return is(trimmed, component.tokens, 0, component.tokens.length)
      ? trimmed
      : null;
  };
}

/**
 * The values that differ from their initial value, or `fallback` when all are
 * initial, since a shorthand needs one component.
 *
 * @param {readonly (string | undefined)[]} values - undefined for an omitted
 *   value that has no known initial
 * @param {readonly (string | undefined)[]} initials - lowercase, one per value;
 *   undefined keeps the value
 * @param {string} [fallback]
 * @return {string}
 */
export function nonInitialText(values, initials, fallback = 'none') {
  const components = [];
  for (let slot = 0; slot < values.length; slot++) {
    const value = values[slot];
    if (value !== undefined && asciiLowerCase(value) !== initials[slot]) {
      components.push(value);
    }
  }
  return components.length ? componentsText(components) : fallback;
}
