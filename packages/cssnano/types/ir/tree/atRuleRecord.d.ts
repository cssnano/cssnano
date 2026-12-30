import { AT_RULE_BLOCK, BlockRecord, NodeEntry } from '../blockRecord.js';
import type { AtRule } from 'postcss';
import type { AT_RULE_STATEMENT } from '../blockRecord.js';
import type { RunContext } from '../../run/runContext.js';
/**
 * The name a record holds: the ASCII-folded name, except that `@CHARSET` keeps
 * its spelling. Browsers read an encoding only from the exact lowercase bytes,
 * so any other case is an ordinary unknown at-rule.
 *
 * @param {string} written
 * @return {string}
 */
export declare function recordNameOf(written: string): string;
/**
 * Builds the record of an at-rule with a block or a statement. Both take the
 * same name, category, prelude, written prelude and afterName.
 *
 * @param {RunContext} context
 * @param {typeof AT_RULE_BLOCK | typeof AT_RULE_STATEMENT} kind
 * @param {AtRule} child
 * @param {string} space the escaped space of the prelude, from escapedSpaceOf
 * @param {boolean} followedByElse whether an `@else` follows the at-rule
 * @return {BlockRecord | NodeEntry}
 */
export declare function atRuleRecord(context: RunContext, kind: typeof AT_RULE_BLOCK | typeof AT_RULE_STATEMENT, child: AtRule, space: string, followedByElse: boolean): BlockRecord | NodeEntry;
//# sourceMappingURL=atRuleRecord.d.ts.map