import cssnanoUtils from '#utils';
import { isOneFunction, mathType } from './mathType.js';
import { closingTokens } from './valueComponents.js';
import { colorFunctions } from '../../ir/spec.js';
import { isSubstitution } from '../../ir/unresolved.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */

const { TokenType, asciiLowerCase, closeForOpening, decoded, skipTrivia } =
  cssnanoUtils;

const angleUnits = new Set(['deg', 'grad', 'rad', 'turn']);

/**
 * @typedef {object} ColorSyntax
 * @property {number} [hue] the position of the component that takes an angle
 * @property {boolean} [commas] whether commas may separate the components
 * @property {boolean} [colorSpace] whether a color space precedes them
 */

/* The functions whose arguments can be checked. */
const syntaxes = new Map(
  /** @type {[string, ColorSyntax][]} */ ([
    ['rgb', { commas: true }],
    ['rgba', { commas: true }],
    ['hsl', { hue: 0, commas: true }],
    ['hsla', { hue: 0, commas: true }],
    ['hwb', { hue: 0 }],
    ['lab', {}],
    ['lch', { hue: 2 }],
    ['oklab', {}],
    ['oklch', { hue: 2 }],
    ['color', { colorSpace: true }],
  ])
);

/**
 * Reads the arguments of a color function, one component value at a time:
 * three components and an optional `/ alpha`, or three or four separated by
 * commas.
 */
class ColorArguments {
  /** @type {ColorSyntax} */
  #syntax;
  #named = false;
  #components = 0;
  #commas = 0;
  #slash = false;
  #none = false;

  /** @param {ColorSyntax} syntax */
  constructor(syntax) {
    this.#syntax = syntax;
  }

  /**
   * @param {CSSToken} token a token that is a whole component value
   * @return {boolean} whether the syntax allows it here
   */
  read(token) {
    if (token[0] === TokenType.Comma) return this.#comma();
    if (token[0] === TokenType.Delim && decoded(token) === '/') {
      return this.#solidus();
    }
    if (this.#syntax.colorSpace && !this.#named) {
      this.#named = true;
      return token[0] === TokenType.Ident;
    }
    const position = this.#place();
    switch (token[0]) {
      case TokenType.Number:
      case TokenType.Percentage:
        return position !== undefined;
      case TokenType.Dimension:
        return (
          position !== undefined &&
          position === this.#syntax.hue &&
          angleUnits.has(
            asciiLowerCase(/** @type {{unit: string}} */ (token[4]).unit)
          )
        );
      case TokenType.Ident:
        this.#none = true;
        return (
          position !== undefined && asciiLowerCase(decoded(token)) === 'none'
        );
      default:
        return false;
    }
  }

  /**
   * @param {readonly CSSToken[]} tokens
   * @param {number} start the index of the token that opens a block
   * @param {number} end the index just past the token that closes it
   * @return {boolean} whether the block is a math function allowed here
   */
  readBlock(tokens, start, end) {
    if (this.#syntax.colorSpace && !this.#named) return false;
    if (this.#place() === undefined) return false;
    if (tokens[start][0] !== TokenType.Function) return false;
    const type = mathType(tokens, start, end);
    return type === 'number' || type === 'percentage';
  }

  /** @return {boolean} whether the arguments read make a whole color */
  isComplete() {
    if (this.#commas === 0) {
      return this.#components === (this.#slash ? 4 : 3);
    }
    /* The comma form has no `none`. */
    return (
      !this.#none &&
      this.#components === this.#commas + 1 &&
      this.#components >= 3
    );
  }

  /** @return {number | undefined} the position of the next component */
  #place() {
    const position = this.#components++;
    if (position > 3) return undefined;
    if (this.#commas > 0) {
      return position === this.#commas ? position : undefined;
    }
    return position < 3 || this.#slash ? position : undefined;
  }

  /** @return {boolean} */
  #comma() {
    const follows = this.#components === this.#commas + 1;
    this.#commas++;
    return follows && !this.#slash && this.#syntax.commas === true;
  }

  /** @return {boolean} */
  #solidus() {
    const follows =
      this.#components === 3 && this.#commas === 0 && !this.#slash;
    this.#slash = true;
    return follows;
  }
}

/**
 * Arguments that hold a substitution function are accepted: the browser checks
 * them only after substitution.
 *
 * @param {readonly CSSToken[]} tokens
 * @param {number} start the index of the function token
 * @param {number} end the index just past its closing parenthesis
 * @param {ColorSyntax | undefined} syntax
 * @return {boolean}
 */
function acceptsArguments(tokens, start, end, syntax) {
  const read = new ColorArguments(syntax ?? {});
  let valid = syntax !== undefined;
  let depth = 0;
  let block = start;

  for (let index = start + 1; index < end - 1; index++) {
    const type = tokens[index][0];
    if (isSubstitution(tokens, index, index + 1)) return true;
    if (closeForOpening(type) !== undefined) {
      if (depth === 0) block = index;
      depth++;
    } else if (depth > 0) {
      if (closingTokens.has(type) && --depth === 0) {
        valid &&= read.readBlock(tokens, block, index + 1);
      }
    } else if (type !== TokenType.Whitespace && type !== TokenType.Comment) {
      valid &&= read.read(tokens[index]);
    }
  }

  return valid && read.isComplete();
}

/**
 * Whether a component is one color function whose syntax is recognized. A
 * browser drops a whole shorthand that holds an invalid color, so anything
 * else fails closed, including relative colors and `color-mix()`.
 *
 * Color functions have no prefixed spellings, so the name is compared as
 * written: `-webkit-rgb()` is none.
 *
 * @param {readonly CSSToken[] | undefined} tokens
 * @param {number} start
 * @param {number} end
 * @return {boolean}
 */
export function isColorFunction(tokens, start, end) {
  if (tokens === undefined) return false;
  const index = skipTrivia(tokens, start, end);
  if (index === end || tokens[index][0] !== TokenType.Function) return false;
  const name = asciiLowerCase(decoded(tokens[index]));
  return (
    colorFunctions.has(name) &&
    isOneFunction(tokens, index, end) &&
    acceptsArguments(tokens, index, end, syntaxes.get(name))
  );
}
