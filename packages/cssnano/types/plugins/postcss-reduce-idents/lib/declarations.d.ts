import { tokenEdits } from './value.js';
import { ValueBuffer } from '../../../values/valueBuffer.js';
import type { ArenaIndex } from '../../../ir/blockRecord.js';
import type { BlockRecords } from '../../../ir/blockRecords.js';
import type { TokenLists } from '../../../ir/tokenLists.js';
import type { RunContext } from '../../../run/runContext.js';
export type CSSToken = import('@csstools/css-tokenizer').CSSToken;
export type ReadDeclaration = {
    index: ArenaIndex;
    value: string;
    tokens: readonly CSSToken[];
};
export type CustomPropertyNames = {
    idents: Set<string>;
    strings: Set<string>;
};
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
declare function readDeclaration(index: ArenaIndex, records: BlockRecords, tokenLists: TokenLists): ReadDeclaration;
/**
 * @param {ReadDeclaration} declaration
 * @param {Parameters<typeof tokenEdits>[1]} callback
 * @param {Map<string, number[]>} [functions]
 * @return {ValueBuffer | undefined} the edited value, if any token changed
 */
declare function editDeclaration({ value, tokens }: ReadDeclaration, callback: Parameters<typeof tokenEdits>[1], functions?: Map<string, number[]>): ValueBuffer | undefined;
/**
 * Write an edited value back, keeping the raw of a value left as it was.
 *
 * @param {BlockRecords} records
 * @param {RunContext} context
 * @param {ReadDeclaration} declaration
 * @param {ValueBuffer | undefined} buffer
 */
declare function writeChanged(records: BlockRecords, context: RunContext, { index, value }: ReadDeclaration, buffer: ValueBuffer | undefined): void;
export { editDeclaration, readDeclaration, writeChanged };
//# sourceMappingURL=declarations.d.ts.map