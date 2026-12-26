import { NumberType, TokenType } from '@csstools/css-tokenizer';
import cssnanoUtils from '#utils';
import { isRecordAttached } from '../../run/symbolLists.js';
import { writeValue } from '../../ir/valueEdits.js';
import { integer } from '../../values/tokenConstructors.js';

const { asciiLowerCase, skipTrivia } = cssnanoUtils;

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {ArenaIndex} from '../../ir/blockRecord.js' */
/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** @import {RecordSymbolLists} from '../../run/symbolLists.js' */
/** @import {RunContext} from '../../run/runContext.js' */

/**
 * The largest z-index browsers keep distinct: they store it as a signed 32-bit
 * integer and clamp anything above.
 */
export const MAX_Z_INDEX = 2147483647;

/**
 * @typedef {object} Options
 * @property {number} [startIndex] The first positive integer z-index to assign, so z-indices from other sources can be overridden. (default: 1)
 */

/**
 * Rebases the z-index values of the walk up's lists to small
 * integers that keep their order. Rebasing is only safe when every index is
 * a positive number, so one negative value leaves them all alone. So do more
 * layers than fit below the largest z-index, which browsers would clamp together.
 *
 * @param {RecordSymbolLists} lists
 * @param {Options} options
 * @param {unknown} _remove
 * @param {BlockRecords} records
 * @param {RunContext} context
 * @return {void}
 */
export function zindexSymbols(lists, options, _remove, records, context) {
  /** @type {Map<ArenaIndex, number>} */
  const layers = new Map();
  for (const index of lists.zIndexDecls) {
    if (!isRecordAttached(records, index)) continue;
    const layer = integerOf(records, context, index);
    if (layer === undefined || layer === 0) continue;
    if (layer < 0) return;
    // An integer this large may not be exact, so it cannot be ranked.
    if (!Number.isSafeInteger(layer)) continue;
    layers.set(index, layer);
  }

  const start = options.startIndex || 1;
  const distinct = new Set(layers.values());
  if (start + distinct.size - 1 > MAX_Z_INDEX) return;
  const ranks = new Map(
    [...distinct]
      .toSorted((a, b) => a - b)
      .map((layer, rank) => [layer, integer(start + rank)])
  );
  for (const [index, layer] of layers) {
    writeValue(records, context, index, [
      /** @type {CSSToken} */ (ranks.get(layer)),
    ]);
  }
}

/**
 * The <integer> a declaration's value is, or undefined for any other value.
 * A value such as `5.5`, `5px` or `1 2` is invalid, and rewriting it to an
 * integer would make the declaration valid. A calc() of one number is valid:
 * it rounds to the nearest integer, and a half rounds up.
 *
 * @param {BlockRecords} records
 * @param {RunContext} context
 * @param {ArenaIndex} index
 * @return {number | undefined}
 */
function integerOf(records, context, index) {
  const { valueList } = /** @type {DeclarationRecord} */ (records.entry(index));
  const list = context.tokenLists.get(valueList);
  const first = skipTrivia(list, 0);
  const token = list[first];
  if (token === undefined) return undefined;
  if (token[0] === TokenType.Number) {
    return token[4].type === NumberType.Integer && endsAfter(list, first)
      ? token[4].value
      : undefined;
  }
  if (
    token[0] !== TokenType.Function ||
    asciiLowerCase(token[4].value) !== 'calc'
  ) {
    return undefined;
  }
  const inner = skipTrivia(list, first + 1);
  const number = list[inner];
  if (number?.[0] !== TokenType.Number) return undefined;
  const close = skipTrivia(list, inner + 1);
  return list[close]?.[0] === TokenType.CloseParen && endsAfter(list, close)
    ? Math.round(number[4].value)
    : undefined;
}

/**
 * Whether only whitespace and comments follow a token.
 *
 * @param {readonly CSSToken[]} list
 * @param {number} index
 * @return {boolean}
 */
function endsAfter(list, index) {
  return skipTrivia(list, index + 1) >= list.length;
}
