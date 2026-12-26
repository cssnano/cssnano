import cssnanoUtils from '#utils';
import convert, {
  formatNumber,
  requiresZeroUnit,
  roundToPrecision,
  spelledLength,
} from './convert.js';
import { keepJoiningSign } from './keepJoiningSign.js';
import { unitlessJoinsNext } from './unitlessJoinsNext.js';
import { numericSource } from './numericSource.js';
import { zeroUnitsKeptIn } from './zeroUnitFunctions.js';
import { numeric as numericToken } from '../../../values/tokenConstructors.js';

const { TokenType, asciiLowerCase, closeForOpening, decoded, lengthUnits } =
  cssnanoUtils;

/** @typedef {Parameters<typeof convert>[2]} ConvertOptions */
/** @typedef {{precision?: false | number, transformCustomProperties?: boolean} & ConvertOptions} Options */
/** @typedef {import('./convert.js').Spelling} Spelling */
/** @typedef {ReturnType<typeof cssnanoUtils.tokens>[number]} CSSToken */
/** @typedef {{keepZeroPercent: boolean, keepZeroLength: boolean, clampAlpha: boolean, isAlpha: boolean, isInteger: boolean, isFont: boolean, isCustomProperty: boolean}} ReplacementFlags */

/**
 * @param {string} unit
 * @param {string} lowerCasedUnit
 * @param {Options} opts
 * @param {boolean} keepZeroPercent
 * @param {boolean} keepZeroLength
 * @return {Spelling}
 */
function formatZero(
  unit,
  lowerCasedUnit,
  opts,
  keepZeroPercent,
  keepZeroLength
) {
  if (requiresZeroUnit(lowerCasedUnit)) {
    return convert(0, unit, opts);
  }
  if (unit === '%') {
    return { representation: '0', unit: keepZeroPercent ? '%' : '' };
  }
  if (lengthUnits.has(lowerCasedUnit)) {
    return { representation: '0', unit: keepZeroLength ? unit : '' };
  }
  return { representation: '0', unit: '' };
}

/**
 * @param {string} raw the source of a number without a unit
 * @return {boolean}
 */
function writtenAsInteger(raw) {
  return !raw.includes('.') && !raw.toLowerCase().includes('e');
}

/** @param {number} number @param {string} unit @param {string} raw @param {Options} opts @param {boolean} keepZeroPercent @param {boolean} keepZeroLength @param {boolean} hasDecimal @return {Spelling | undefined} the spelling, or undefined to keep the source */
function parseNumber(
  number,
  unit,
  raw,
  opts,
  keepZeroPercent,
  keepZeroLength,
  hasDecimal
) {
  if (raw.includes('\\')) return undefined;
  const lowerCasedUnit = asciiLowerCase(unit);
  if (
    unit !== '' &&
    unit !== '%' &&
    !lengthUnits.has(lowerCasedUnit) &&
    !requiresZeroUnit(lowerCasedUnit)
  )
    return undefined;
  // A value that overflows to Infinity has no CSS spelling, so it stays as written.
  if (!Number.isFinite(number)) return undefined;
  let num = number;
  if (
    typeof opts.precision === 'number' &&
    opts.precision >= 0 &&
    (hasDecimal || !Number.isInteger(num))
  ) {
    num = roundToPrecision(num, opts.precision);
  }
  if (num === 0) {
    return formatZero(
      unit,
      lowerCasedUnit,
      opts,
      keepZeroPercent,
      keepZeroLength
    );
  }
  // An exponent is never a valid <integer>, so a bare number written as an
  // integer may sit where only <integer> is allowed. Dimensions and numbers
  // already written as non-integers cannot.
  if (unit === '') {
    return {
      representation: formatNumber(num, !writtenAsInteger(raw)),
      unit: '',
    };
  }
  return convert(num, unit, opts);
}

/** @param {Spelling} spelling @param {number} number @param {string} unit @param {Options} opts @param {boolean} [clamp] @return {Spelling} */
function clampOpacity(spelling, number, unit, opts, clamp = true) {
  if (unit === '%') {
    if (clamp) {
      if (number >= 100) return { representation: '1', unit: '' };
      if (number <= 0) return { representation: '0', unit: '' };
    }
    let decimalNumber = Number((number / 100).toPrecision(15));
    if (typeof opts.precision === 'number' && opts.precision >= 0) {
      decimalNumber = roundToPrecision(decimalNumber, opts.precision);
    }
    const decimal = formatNumber(decimalNumber);
    return decimal.length < spelledLength(spelling)
      ? { representation: decimal, unit: '' }
      : spelling;
  }
  if (clamp) {
    if (number > 1) return { representation: '1', unit: '' };
    if (number < 0) return { representation: '0', unit: '' };
  }
  return spelling;
}

/** @param {string} str @return {string} */
export function stripVendorPrefix(str) {
  if (str.charCodeAt(0) !== 45 /* '-' */) return str;
  if (str.startsWith('-webkit-')) return str.slice(8);
  if (str.startsWith('-moz-')) return str.slice(5);
  if (str.startsWith('-ms-')) return str.slice(4);
  if (str.startsWith('-o-')) return str.slice(3);
  return str;
}

/**
 * Whether a spelling is the source text. The length check makes the two
 * affixes cover the whole text, so the text is never joined.
 *
 * @param {Spelling} spelling
 * @param {string} raw
 * @return {boolean}
 */
function spellsSource(spelling, raw) {
  return (
    raw.length === spelledLength(spelling) &&
    raw.startsWith(spelling.representation) &&
    raw.endsWith(spelling.unit)
  );
}

/**
 * @param {Spelling} replacement
 * @param {string} raw
 * @param {boolean} isAlpha
 * @param {boolean} isConvertibleZero
 * @return {boolean}
 */
function shouldReplace(replacement, raw, isAlpha, isConvertibleZero) {
  if (spellsSource(replacement, raw)) return false;
  const length = spelledLength(replacement);
  if (length < raw.length) return true;
  return (isAlpha || isConvertibleZero) && length <= raw.length;
}

class FrameStack {
  /** @type {string[]} */
  #closeStack = [];
  #keepZeroPercent;
  #keepZeroLength;
  #keepZeroPercentDepth = -1;
  #keepZeroLengthDepth = -1;
  #skippedDepth = -1;

  /**
   * @param {boolean} keepZeroPercent
   * @param {boolean} keepZeroLength
   */
  constructor(keepZeroPercent, keepZeroLength) {
    this.#keepZeroPercent = keepZeroPercent;
    this.#keepZeroLength = keepZeroLength;
  }

  get isTopLevel() {
    return this.#closeStack.length === 0;
  }

  get isSkipped() {
    return this.#skippedDepth !== -1;
  }

  get keepZeroPercent() {
    return this.#keepZeroPercent || this.#keepZeroPercentDepth !== -1;
  }

  get keepZeroLength() {
    return this.#keepZeroLength || this.#keepZeroLengthDepth !== -1;
  }

  /** @param {string} name the lowercased name, without a vendor prefix */
  #enterFunction(name) {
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
      if (close !== undefined) this.#closeStack.push(close);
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
      }
      return true;
    }
    return false;
  }
}

/** @typedef {{index: number, raw: string, number: number, unit: string, hasDecimal: boolean}} NumericSource */

/**
 * @param {NumericSource} source
 * @param {boolean} isLineHeight
 * @param {FrameStack} frames
 * @param {Options} opts
 * @param {ReplacementFlags} flags
 * @return {Spelling | undefined} the new spelling, or undefined to keep the source
 */
function processNumericToken(source, isLineHeight, frames, opts, flags) {
  const isAlpha = flags.isAlpha && frames.isTopLevel;
  // An alpha value is a <number> or a <percentage>, so a dimension makes the
  // declaration invalid. Clamping it or dropping a zero's unit would make it
  // valid, so it stays as written.
  if (isAlpha && source.unit !== '' && source.unit !== '%') return undefined;
  // `1.0` and `1e0` are never an <integer>, so writing them as `1` would make
  // an ignored declaration valid. A math function rounds its result instead.
  if (flags.isInteger && frames.isTopLevel && !writtenAsInteger(source.raw)) {
    return undefined;
  }
  const currentKeepZeroPercent = frames.keepZeroPercent || isLineHeight;
  const currentKeepZeroLength = frames.keepZeroLength || isLineHeight;

  const converted = parseNumber(
    source.number,
    source.unit,
    source.raw,
    opts,
    currentKeepZeroPercent,
    currentKeepZeroLength,
    source.hasDecimal
  );
  // Only opacity can still change a kept number, by clamping it, so only
  // that path builds a spelling for the source.
  if (converted === undefined && !isAlpha) return undefined;
  const spelling = converted ?? { representation: source.raw, unit: '' };
  const replacement = isAlpha
    ? clampOpacity(spelling, source.number, source.unit, opts, flags.clampAlpha)
    : spelling;
  const isConvertibleZero =
    source.number === 0 && requiresZeroUnit(asciiLowerCase(source.unit));

  return shouldReplace(replacement, source.raw, isAlpha, isConvertibleZero)
    ? replacement
    : undefined;
}

/**
 * The edits that shorten the numbers of a value, each replacing the tokens of
 * one number, sign included, with one token. Edits come in ascending order,
 * ready for ValueBuffer.replaceRanges.
 *
 * @param {readonly CSSToken[]} input the tokens of the value
 * @param {ReplacementFlags} flags
 * @param {Options} opts
 * @return {{start: number, end: number, tokens: CSSToken[]}[]}
 */
export function findReplacements(input, flags, opts) {
  /** @type {{start: number, end: number, tokens: CSSToken[]}[]} */
  const edits = [];
  const frames = new FrameStack(flags.keepZeroPercent, flags.keepZeroLength);
  let afterFontSlash = false;

  for (let index = 0; index < input.length; index++) {
    const token = input[index];
    if (frames.advance(token)) {
      if (frames.isTopLevel && afterFontSlash) afterFontSlash = false;
      continue;
    }
    if (frames.isSkipped) continue;

    const type = token[0];
    if (frames.isTopLevel) {
      if (type === TokenType.Whitespace || type === TokenType.Comment) {
        continue;
      }
      if (flags.isFont && type === TokenType.Delim && token[1] === '/') {
        afterFontSlash = true;
        continue;
      }
    }

    const wasAfterFontSlash = frames.isTopLevel && afterFontSlash;
    if (afterFontSlash) afterFontSlash = false;

    if (
      type !== TokenType.Number &&
      type !== TokenType.Dimension &&
      type !== TokenType.Percentage
    ) {
      continue;
    }

    const previous = input[index - 1];
    const first = index;
    const source = numericSource(input, index);
    if (!source) continue;
    index = source.index;

    const spelling = processNumericToken(
      source,
      wasAfterFontSlash,
      frames,
      opts,
      flags
    );
    if (spelling && !unitlessJoinsNext(spelling, input[source.index + 1])) {
      const joined = keepJoiningSign(spelling, source, previous);
      edits.push({
        start: first,
        end: source.index + 1,
        tokens: [numericToken(joined.representation, joined.unit)],
      });
    }
  }
  return edits;
}
