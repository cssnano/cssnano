import cssnanoUtils from '#utils';
import { takesInteger } from './integerFunctions.js';
import { stripVendorPrefix } from './stripVendorPrefix.js';
import { zeroUnitsKeptIn } from './zeroUnitFunctions.js';

const { TokenType, closeForOpening, decoded, substitutionFunctions } =
  cssnanoUtils;

/**
 * The functions and brackets open at a token of a value, and what they and the
 * property allow for a number there.
 */
export class FrameStack {
  /** @type {string[]} */
  #closeStack = [];
  #keepZeroPercent;
  #keepZeroLength;
  #keepZeroPercentDepth = -1;
  #keepZeroLengthDepth = -1;
  /**
   * Whether a bare number must be an <integer>, for the top level and then for
   * each open function or bracket.
   *
   * @type {boolean[]}
   */
  #integerOnly;
  #skippedDepth = -1;

  /**
   * @param {boolean} keepZeroPercent
   * @param {boolean} keepZeroLength
   * @param {boolean} integerOnly
   */
  constructor(keepZeroPercent, keepZeroLength, integerOnly) {
    this.#integerOnly = [integerOnly];
    this.#keepZeroPercent = keepZeroPercent;
    this.#keepZeroLength = keepZeroLength;
  }

  get isTopLevel() {
    return this.#closeStack.length === 0;
  }

  get isSkipped() {
    return this.#skippedDepth !== -1;
  }

  /** Whether a bare number here must be an <integer>. */
  get integerOnly() {
    return this.#integerOnly[this.#closeStack.length];
  }

  get keepZeroPercent() {
    return this.#keepZeroPercent || this.#keepZeroPercentDepth !== -1;
  }

  get keepZeroLength() {
    return this.#keepZeroLength || this.#keepZeroLengthDepth !== -1;
  }

  /** @param {string} name the lowercased name, without a vendor prefix */
  #enterFunction(name) {
    // A substitution such as var() puts its fallback in the place of the
    // function, so the fallback must be an <integer> where the function must.
    // A math function rounds its result, so its arguments may be any number.
    this.#integerOnly.push(
      takesInteger.has(name) ||
        (this.integerOnly && substitutionFunctions.has(name))
    );
    this.#closeStack.push(TokenType.CloseParen);
    const depth = this.#closeStack.length;
    const kept = zeroUnitsKeptIn.get(name);
    if (kept?.percent && this.#keepZeroPercentDepth === -1) {
      this.#keepZeroPercentDepth = depth;
    }
    if (kept?.length && this.#keepZeroLengthDepth === -1) {
      this.#keepZeroLengthDepth = depth;
    }
    if (name === 'url' && this.#skippedDepth === -1) {
      this.#skippedDepth = depth;
    }
  }

  /**
   * @param {ReturnType<typeof cssnanoUtils.tokens>[number]} token
   * @return {boolean}
   */
  advance(token) {
    const type = token[0];
    if (type === TokenType.Function) {
      this.#enterFunction(stripVendorPrefix(decoded(token).toLowerCase()));
      return true;
    }
    if (
      type === TokenType.OpenParen ||
      type === TokenType.OpenSquare ||
      type === TokenType.OpenCurly
    ) {
      const close = closeForOpening(type);
      if (close !== undefined) {
        this.#integerOnly.push(this.integerOnly);
        this.#closeStack.push(close);
      }
      return true;
    }
    if (
      type === TokenType.CloseParen ||
      type === TokenType.CloseSquare ||
      type === TokenType.CloseCurly
    ) {
      if (
        this.#closeStack.length > 0 &&
        this.#closeStack[this.#closeStack.length - 1] === type
      ) {
        const depth = this.#closeStack.length;
        if (depth === this.#keepZeroPercentDepth) {
          this.#keepZeroPercentDepth = -1;
        }
        if (depth === this.#keepZeroLengthDepth) this.#keepZeroLengthDepth = -1;
        if (depth === this.#skippedDepth) this.#skippedDepth = -1;
        this.#closeStack.pop();
        this.#integerOnly.pop();
      }
      return true;
    }
    return false;
  }
}
