import { tokenEdits } from './value.js';
import {
  declaredValue,
  declaredValueTokens,
} from '../../../ir/declaredText.js';
import { writeValue } from '../../../ir/valueEdits.js';
import { ValueBuffer } from '../../../values/valueBuffer.js';

/** @import {ArenaIndex} from '../../../ir/blockRecord.js' */
/** @import {BlockRecords} from '../../../ir/blockRecords.js' */
/** @import {DeclarationRecord} from '../../../ir/declarationRecord.js' */
/** @import {TokenLists} from '../../../ir/tokenLists.js' */
/** @import {RunContext} from '../../../run/runContext.js' */
/** @typedef {import('@csstools/css-tokenizer').CSSToken} CSSToken */

/**
 * @typedef {{index: ArenaIndex, value: string, tokens: readonly CSSToken[]}} ReadDeclaration
 */
/**
 * The names custom properties, custom functions and mixins spell, which may
 * stand for any name once they are substituted.
 *
 * @typedef {{idents: Set<string>, strings: Set<string>}} CustomPropertyNames
 */

/**
 * @param {ArenaIndex} index
 * @param {BlockRecords} records
 * @param {TokenLists} tokenLists
 * @return {ReadDeclaration}
 */
function readDeclaration(index, records, tokenLists) {
  const record = /** @type {DeclarationRecord} */ (records.entry(index));
  const value = declaredValue(tokenLists, record);
  return {
    index,
    value,
    tokens: declaredValueTokens(tokenLists, record, value),
  };
}

/**
 * @param {ReadDeclaration} declaration
 * @param {Parameters<typeof tokenEdits>[1]} callback
 * @param {Map<string, number[]>} [functions]
 * @return {ValueBuffer | undefined} the edited value, if any token changed
 */
function editDeclaration({ value, tokens }, callback, functions) {
  const edits = tokenEdits(tokens, callback, functions);
  if (edits.length === 0) return undefined;
  const buffer = new ValueBuffer(value, undefined, tokens);
  buffer.replaceRanges(edits);
  return buffer;
}

/**
 * Write an edited value back, keeping the raw of a value left as it was.
 *
 * @param {BlockRecords} records
 * @param {RunContext} context
 * @param {ReadDeclaration} declaration
 * @param {ValueBuffer | undefined} buffer
 */
function writeChanged(records, context, { index, value }, buffer) {
  if (buffer !== undefined && buffer.text() !== value) {
    writeValue(records, context, index, buffer.tokens());
  }
}

export { editDeclaration, readDeclaration, writeChanged };
