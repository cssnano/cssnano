import cssnanoUtils from '#utils';
import { takesInteger } from './integerFunctions.js';
import { stripVendorPrefix } from './stripVendorPrefix.js';
import { dropsZeroLengthIn, dropsZeroPercentIn } from './zeroUnitFunctions.js';
import { argumentPositions } from './zeroUnitPositions.js';

const { TokenType, closeForOpening, decoded, substitutionFunctions } =
  cssnanoUtils;

/** @typedef {ReturnType<typeof cssnanoUtils.tokens>[number]} CSSToken */
/** @import {ZeroUnitPositions} from './zeroUnitPositions.js' */

/**
 * What a number must keep at the top level, or in an open function or bracket.
 *
 * @typedef {object} Frame
 * @property {string} close the token type that closes it
 * @property {boolean} keepZeroPercent
 * @property {boolean} keepZeroLength
 * @property {boolean} keepQuirksNumbers quirks-mode handling: whether a bare
 *   number stays
 * @property {boolean} integerOnly whether a bare number must be an <integer>
 * @property {ZeroUnitPositions | undefined} positions
 * @property {number} position the current argument, or the current value of a
 *   property
 * @property {boolean} substituted whether a substitution came before, which may
 *   stand for several arguments or values
 */

/** @typedef {{keepZeroPercent: boolean, keepZeroLength: boolean, keepQuirksNumbers: boolean, integerOnly: boolean, valuePositions: ZeroUnitPositions | undefined}} PropertyRules */

/**
 * @param {Frame} frame
 * @param {ZeroUnitPositions} positions
 * @param {boolean} keep
 */
function setKept(frame, positions, keep) {
  if (positions.unit === 'percentage') frame.keepZeroPercent = keep;
  else frame.keepZeroLength = keep;
}

/**
 * @param {Frame} frame
 * @param {ZeroUnitPositions} positions
 * @param {number} position
 */
function moveTo(frame, positions, position) {
  frame.position = position;
  const shifted = frame.substituted && positions.to !== Infinity;
  setKept(
    frame,
    positions,
    shifted || position < positions.from || position >= positions.to
  );
}

/**
 * The functions and brackets open at a token of a value, and what they and the
 * property allow for a number there.
 */
export class FrameStack {
  /** @type {Frame[]} the open functions and brackets around the current one */
  #outer = [];
  /** @type {Frame} */
  #current;
  #skippedDepth = -1;

  /** @param {PropertyRules} property what it allows at the top level */
  constructor(property) {
    this.#current = {
      close: '',
      keepZeroPercent: property.keepZeroPercent,
      keepZeroLength: property.keepZeroLength,
      keepQuirksNumbers: property.keepQuirksNumbers,
      integerOnly: property.integerOnly,
      positions: property.valuePositions,
      position: -1,
      substituted: false,
    };
  }

  get isTopLevel() {
    return this.#outer.length === 0;
  }

  get isSkipped() {
    return this.#skippedDepth !== -1;
  }

  /** Whether a bare number here must be an <integer>. */
  get integerOnly() {
    return this.#current.integerOnly;
  }

  /** Whether a bare number here stays as written because of quirks mode. */
  get keepQuirksNumbers() {
    return this.#current.keepQuirksNumbers;
  }

  get keepZeroPercent() {
    return this.#current.keepZeroPercent;
  }

  get keepZeroLength() {
    return this.#current.keepZeroLength;
  }

  /** @param {Frame} frame */
  #enter(frame) {
    this.#outer.push(this.#current);
    this.#current = frame;
  }

  /**
   * A plain bracket, or a substitution such as var(), whose fallback goes in
   * the place of the function: the contents are held to what the place allows.
   *
   * @param {string} close
   */
  #enterSamePlace(close) {
    const { keepZeroPercent, keepZeroLength, keepQuirksNumbers, integerOnly } =
      this.#current;
    this.#enter({
      close,
      keepZeroPercent,
      keepZeroLength,
      keepQuirksNumbers,
      integerOnly,
      positions: undefined,
      position: 0,
      substituted: false,
    });
  }

  /** @param {string} name the lowercased name, without a vendor prefix */
  #enterFunction(name) {
    if (substitutionFunctions.has(name)) {
      this.#markSubstitution();
      this.#enterSamePlace(TokenType.CloseParen);
      return;
    }
    const positions = argumentPositions.get(name);
    /** @type {Frame} */
    const frame = {
      close: TokenType.CloseParen,
      keepZeroPercent: !dropsZeroPercentIn.has(name),
      keepZeroLength: !dropsZeroLengthIn.has(name),
      keepQuirksNumbers: false,
      // A math function rounds its result, so its arguments may be any number.
      integerOnly: takesInteger.has(name),
      positions,
      position: 0,
      substituted: false,
    };
    if (positions !== undefined) moveTo(frame, positions, 0);
    this.#enter(frame);
    if (name === 'url' && this.#skippedDepth === -1) {
      this.#skippedDepth = this.#outer.length;
    }
  }

  /** What follows may be in a later position than its place suggests. */
  #markSubstitution() {
    const frame = this.#current;
    const { positions } = frame;
    if (positions === undefined) return;
    frame.substituted = true;
    if (frame.position === 0 || positions.to !== Infinity) {
      setKept(frame, positions, true);
    }
  }

  /**
   * Follows the arguments of a function, or the values of a property.
   *
   * @param {CSSToken} token
   */
  #followPosition(token) {
    const frame = this.#current;
    const { positions } = frame;
    if (positions === undefined) return;
    const type = token[0];
    if (this.isTopLevel) {
      if (type !== TokenType.Whitespace && type !== TokenType.Comment) {
        moveTo(frame, positions, frame.position + 1);
      }
    } else if (type === TokenType.Comma) {
      moveTo(frame, positions, frame.position + 1);
    } else if (
      type === TokenType.Ident &&
      frame.position === 0 &&
      !frame.substituted
    ) {
      const keyword = decoded(token).toLowerCase();
      if (keyword === positions.startsAt) setKept(frame, positions, false);
      else if (keyword === positions.stopsAt) setKept(frame, positions, true);
    }
  }

  /**
   * @param {CSSToken} token
   * @return {boolean}
   */
  advance(token) {
    const type = token[0];
    if (
      type === TokenType.CloseParen ||
      type === TokenType.CloseSquare ||
      type === TokenType.CloseCurly
    ) {
      if (this.#current.close === type) {
        if (this.#outer.length === this.#skippedDepth) this.#skippedDepth = -1;
        this.#current = /** @type {Frame} */ (this.#outer.pop());
      }
      return true;
    }
    this.#followPosition(token);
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
      if (close !== undefined) this.#enterSamePlace(close);
      return true;
    }
    return false;
  }
}
