import cssnanoUtils from '#utils';
import { isCssWideKeyword } from '../isCssWideKeyword.js';
import {
  nonInitialText,
  ruleComponent,
  singleComponent,
  unorderedFamily,
} from './pairFamilyBuilders.js';

/** @import {PairFamily, Parser} from './pairForms.js'; */
/** @import {CSSToken} from '@csstools/css-tokenizer'; */

const { asciiLowerCase, TokenType, trimCSSWhitespace } = cssnanoUtils;

/**
 * Identifiers that a `<counter-style-name>` may not be: the position keywords
 * would be read as the position, and the others are reserved.
 */
const reservedTypes = new Set(['inside', 'outside', 'auto', 'default']);

/**
 * A `<counter-style>` or a string. `none` is the type's own keyword, and it
 * is kept, as is any name the browser would parse as a counter style.
 *
 * @type {Parser}
 */
function listStyleType(decl) {
  const trimmed = trimCSSWhitespace(decl.value);
  if (isCssWideKeyword(trimmed)) return trimmed;
  const component = singleComponent(decl);
  if (component?.tokens.length !== 1) return null;
  const [token] = component.tokens;
  if (token[0] === TokenType.String) return trimmed;
  if (token[0] !== TokenType.Ident) return null;
  const name = asciiLowerCase(token[4].value);
  return reservedTypes.has(name) || isCssWideKeyword(name) ? null : trimmed;
}

/**
 * Whether the component starts with a `url()`, either as a url token or as a
 * function named url.
 *
 * @param {CSSToken[] | undefined} tokens
 * @return {boolean}
 */
function startsWithUrl(tokens) {
  const first = tokens?.[0];
  if (first === undefined) return false;
  return (
    first[0] === TokenType.URL ||
    (first[0] === TokenType.Function &&
      asciiLowerCase(first[4]?.value ?? '') === 'url')
  );
}

/**
 * The image is `none` or a `url()`. Other images, such as gradients, are left
 * alone.
 *
 * @type {Parser}
 */
const listStyleImage = ruleComponent(
  (text, tokens) => asciiLowerCase(text) === 'none' || startsWithUrl(tokens)
);

/**
 * The position keyword. Each keyword is a whole value, so the grammar takes
 * no other form.
 *
 * @type {Parser}
 */
const listStylePosition = ruleComponent((text) =>
  ['inside', 'outside'].includes(asciiLowerCase(text))
);

const listStyleInitials = ['disc', 'outside', 'none'];

/**
 * Type, then position, then image, each omitted at its initial value. A `none`
 * type stays, and without an image beside it sets the image to `none` too,
 * which is the image's initial value.
 *
 * @param {string[]} values - type, position, image
 * @return {string}
 */
function emitListStyle(values) {
  return nonInitialText(values, listStyleInitials, 'disc');
}

/** The types of CSS 2.1, which every browser parses. */
const longstandingTypes = new Set([
  'none',
  'disc',
  'circle',
  'square',
  'decimal',
  'decimal-leading-zero',
  'lower-roman',
  'upper-roman',
  'lower-greek',
  'lower-latin',
  'upper-latin',
  'lower-alpha',
  'upper-alpha',
  'armenian',
  'georgian',
]);

/**
 * An engine that does not know the type drops the whole shorthand that carries
 * it, so the merge needs every target to parse it. An engine with
 * `@counter-style` takes any name, since a rule may define it.
 *
 * @param {string[]} values
 * @return {string[]}
 */
function listStyleFeatures([type]) {
  if (type.startsWith('"') || type.startsWith("'")) {
    return ['keyword:list-style-type-string'];
  }
  return longstandingTypes.has(asciiLowerCase(type)) || isCssWideKeyword(type)
    ? []
    : ['keyword:counter-style-name'];
}

/** @type {PairFamily} */
export const listStyleFamily = unorderedFamily(
  'list-style',
  ['list-style-type', 'list-style-position', 'list-style-image'],
  {
    parseValue: [listStyleType, listStylePosition, listStyleImage],
    initials: listStyleInitials,
    emit: emitListStyle,
    requires: listStyleFeatures,
  }
);
