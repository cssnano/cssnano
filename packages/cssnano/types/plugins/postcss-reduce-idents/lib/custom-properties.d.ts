import type { ArenaIndex } from '../../../ir/blockRecord.js';
import type { BlockRecords } from '../../../ir/blockRecords.js';
import type { RunContext } from '../../../run/runContext.js';
import type { CustomPropertyNames } from './declarations.js';
export type CSSToken = import('@csstools/css-tokenizer').CSSToken;
/**
 * @param {readonly ArenaIndex[]} declarations
 * @param {readonly ArenaIndex[]} parameterRules the `@function`, `@mixin` and
 *   `@apply` rules, whose preludes hold parameter defaults and arguments
 * @param {BlockRecords} records
 * @param {RunContext} context
 * @return {CustomPropertyNames}
 */
export declare function collectCustomPropertyNames(declarations: readonly ArenaIndex[], parameterRules: readonly ArenaIndex[], records: BlockRecords, context: RunContext): CustomPropertyNames;
//# sourceMappingURL=custom-properties.d.ts.map