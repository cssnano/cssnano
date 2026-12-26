import type { ArenaIndex } from '../../../ir/blockRecord.js';
import type { BlockRecords } from '../../../ir/blockRecords.js';
import type { RunContext } from '../../../run/runContext.js';
import type { CustomPropertyNames } from './declarations.js';
export type CSSToken = import('@csstools/css-tokenizer').CSSToken;
export type AtRuleSymbols = {
    atRule: string;
    reserved: Set<string>;
    properties: Set<string>;
    functionProperties?: Set<string>;
    functions?: Map<string, number[]>;
    descriptors?: Set<string>;
    stringNames?: boolean;
};
/** @import {ArenaIndex} from '../../../ir/blockRecord.js' */
/** @import {BlockRecords} from '../../../ir/blockRecords.js' */
/** @import {RunContext} from '../../../run/runContext.js' */
/** @import {ValueBuffer} from '../../../values/valueBuffer.js' */
/** @import {CustomPropertyNames, ReadDeclaration} from './declarations.js' */
/** @typedef {import('@csstools/css-tokenizer').CSSToken} CSSToken */
/**
 * Name the slots of an at-rule-defined name: where it is defined, what
 * references it, which keywords are not names, and whether a string can spell
 * a name.
 *
 * @typedef {{
 *   atRule: string,
 *   reserved: Set<string>,
 *   properties: Set<string>,
 *   functionProperties?: Set<string>,
 *   functions?: Map<string, number[]>,
 *   descriptors?: Set<string>,
 *   stringNames?: boolean,
 * }} AtRuleSymbols
 */
/**
 * Rename the names an at-rule defines and declaration values reference,
 * such as `@keyframes` names. Rename only when definition and reference
 * occur in the same document; names are case-sensitive custom identifiers.
 * Rename nothing when a new name would match a definition or reference that
 * keeps its own.
 * A name that is quoted anywhere is never renamed.
 *
 * @param {AtRuleSymbols} slots
 * @param {(value: string, index: number) => string} encoder
 */
export default function atRuleReducer({ atRule, reserved, properties, functionProperties, functions, descriptors, stringNames, }: AtRuleSymbols, encoder: (value: string, index: number) => string): {
    /**
     * @param {ArenaIndex} index
     * @param {BlockRecords} records
     * @param {RunContext} context
     */
    collect(index: ArenaIndex, records: BlockRecords, context: RunContext): void;
    /**
     * @param {BlockRecords} records
     * @param {RunContext} context
     * @param {CustomPropertyNames} custom
     */
    transform(records: BlockRecords, context: RunContext, custom: CustomPropertyNames): void;
};
//# sourceMappingURL=at-rule-symbols.d.ts.map