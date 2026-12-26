import type { BlockRecords } from '../../ir/blockRecords.js';
import type { RecordSymbolLists } from '../../run/symbolLists.js';
import type { RunContext } from '../../run/runContext.js';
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
export declare const MAX_Z_INDEX = 2147483647;
export type Options = {
    /**
     * The first positive integer z-index to assign, so z-indices from other sources can be overridden. (default: 1)
     */
    startIndex?: number;
};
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
export declare function zindexSymbols(lists: RecordSymbolLists, options: Options, _remove: unknown, records: BlockRecords, context: RunContext): void;
//# sourceMappingURL=index.d.ts.map