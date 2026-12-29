import cssnanoUtils from '#utils';
import convert, {
  formatNumber,
  requiresZeroUnit,
  roundToPrecision,
  spelledLength,
} from './convert.js';
import { numericSource } from './numericSource.js';
import { FrameStack } from './frameStack.js';
import { numeric as numericToken } from '../../../values/tokenConstructors.js';
import { tokensJoin } from '../../../values/touchingTokens.js';
import knownUnits from '../../../utils/knownUnits.js';

const { TokenType, asciiLowerCase, lengthUnits } = cssnanoUtils;

/** @typedef {Parameters<typeof convert>[2]} ConvertOptions */
/** @typedef {{precision?: false | number, transformCustomProperties?: boolean} & ConvertOptions} Options */
/** @typedef {import('./convert.js').Spelling} Spelling */
/** @typedef {ReturnType<typeof cssnanoUtils.tokens>[number]} CSSToken */
/** @typedef {{keepZeroPercent: boolean, keepZeroLength: boolean, keepQuirksNumbers: boolean, valuePositions: import('./zeroUnitPositions.js').ZeroUnitPositions | undefined, clampAlpha: boolean, isAlpha: boolean, integerOnly: boolean, isFont: boolean, isCustomValue: boolean}} ReplacementFlags */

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

/** @param {NumericSource} source @param {string} unit the unit to write @param {string} lowerCasedUnit @param {Options} opts @param {boolean} keepZeroPercent @param {boolean} keepZeroLength @return {Spelling | undefined} the spelling, or undefined to keep the source */
function parseNumber(
  { number, raw, isInteger },
  unit,
  lowerCasedUnit,
  opts,
  keepZeroPercent,
  keepZeroLength
) {
  if (raw.includes('\\')) return undefined;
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
    !Number.isInteger(num)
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
    return { representation: formatNumber(num, !isInteger), unit: '' };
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

/** @typedef {{index: number, raw: string, number: number, unit: string, isInteger: boolean}} NumericSource */

/**
 * The source number in lowercase, exponent and known unit alike, for a number
 * that is not shortened. A custom value keeps its text, which can be read.
 *
 * @param {NumericSource} source
 * @param {string} lower the unit in lowercase
 * @param {boolean} isCustomValue
 * @return {Spelling | undefined}
 */
function lowercasedSource({ raw, unit }, lower, isCustomValue) {
  if (isCustomValue || raw.includes('\\')) return undefined;
  if (unit !== '' && unit !== '%' && !knownUnits.has(lower)) return undefined;
  const text = asciiLowerCase(raw);
  if (text === raw) return undefined;
  return {
    representation: text.slice(0, text.length - unit.length),
    unit: lower,
  };
}

/**
 * Whether respelling a number at all could make an ignored declaration valid,
 * in standards mode or in quirks mode.
 *
 * @param {string} unit
 * @param {boolean} isAlpha
 * @param {FrameStack} frames
 * @return {boolean}
 */
function staysAsWritten(unit, isAlpha, frames) {
  // An alpha value is a <number> or a <percentage>, so a dimension makes the
  // declaration invalid. Clamping it or dropping a zero's unit would make it
  // valid.
  if (isAlpha) return unit !== '' && unit !== '%';
  // Quirks mode reads `1`, but not `1.0`, as a color.
  return frames.keepQuirksNumbers && unit === '';
}

/**
 * @param {NumericSource} source
 * @param {boolean} isLineHeight
 * @param {boolean} isFontSize
 * @param {FrameStack} frames
 * @param {Options} opts
 * @param {ReplacementFlags} flags
 * @return {Spelling | undefined} the new spelling, or undefined to keep the source
 */
function processNumericToken(
  source,
  isLineHeight,
  isFontSize,
  frames,
  opts,
  flags
) {
  const isAlpha = flags.isAlpha && frames.isTopLevel;
  if (staysAsWritten(source.unit, isAlpha, frames)) return undefined;
  const currentKeepZeroPercent = frames.keepZeroPercent || isLineHeight;
  const currentKeepZeroLength =
    (frames.keepZeroLength && !isFontSize) || isLineHeight;

  const lowerCasedUnit = asciiLowerCase(source.unit);

  const converted = parseNumber(
    source,
    flags.isCustomValue ? source.unit : lowerCasedUnit,
    lowerCasedUnit,
    opts,
    currentKeepZeroPercent,
    currentKeepZeroLength
  );
  // `1.0` and `1e0` are never an <integer>, so writing them as `1` could make
  // an ignored declaration valid.
  if (
    frames.integerOnly &&
    source.unit === '' &&
    !source.isInteger &&
    converted !== undefined &&
    Number.isInteger(Number(converted.representation))
  ) {
    return undefined;
  }
  // Only opacity can still change a kept number, by clamping it, so only
  // that path builds a spelling for the source.
  if (converted === undefined && !isAlpha) {
    return lowercasedSource(source, lowerCasedUnit, flags.isCustomValue);
  }
  const spelling = converted ?? { representation: source.raw, unit: '' };
  const replacement = isAlpha
    ? clampOpacity(spelling, source.number, source.unit, opts, flags.clampAlpha)
    : spelling;
  const isConvertibleZero =
    source.number === 0 && requiresZeroUnit(lowerCasedUnit);

  return shouldReplace(replacement, source.raw, isAlpha, isConvertibleZero)
    ? replacement
    : lowercasedSource(source, lowerCasedUnit, flags.isCustomValue);
}

/**
 * Whether the token before a number is a `+` or `-` that would join it.
 *
 * @param {CSSToken | undefined} previous
 * @param {CSSToken} number
 * @return {boolean}
 */
function isJoiningSign(previous, number) {
  return (
    previous?.[0] === TokenType.Delim &&
    (previous[1] === '+' || previous[1] === '-') &&
    tokensJoin(previous, number)
  );
}

/**
 * Whether a zero is the size in `font`, which comes after every other number
 * but the line height. A function may stand for a number, so it is not known.
 *
 * @param {NumericSource} source
 * @param {readonly CSSToken[]} input
 * @param {FrameStack} frames
 * @param {ReplacementFlags} flags
 * @return {boolean}
 */
function isZeroFontSize(source, input, frames, flags) {
  if (!flags.isFont || source.number !== 0 || !frames.isTopLevel) return false;
  for (let index = source.index + 1; index < input.length; index++) {
    const token = input[index];
    const type = token[0];
    if (type === TokenType.Delim && token[1] === '/') return true;
    if (
      type === TokenType.Number ||
      type === TokenType.Dimension ||
      type === TokenType.Percentage ||
      type === TokenType.Function
    ) {
      return false;
    }
  }
  return true;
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
  const frames = new FrameStack(flags);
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

    const first = index;
    const source = numericSource(input, index);
    if (!source) continue;
    index = source.index;

    const spelling = processNumericToken(
      source,
      wasAfterFontSlash,
      isZeroFontSize(source, input, frames, flags),
      frames,
      opts,
      flags
    );
    if (!spelling) continue;
    const replacement = numericToken(spelling.representation, spelling.unit);
    // The space that kept a sign apart would make it an operator in a math
    // function, so the number stays as written.
    if (!isJoiningSign(input[first - 1], replacement)) {
      edits.push({
        start: first,
        end: source.index + 1,
        tokens: [replacement],
      });
    }
  }
  return edits;
}
