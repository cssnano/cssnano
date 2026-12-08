import type { BlockRecord, NodeEntry } from '../../ir/blockRecord.js';
import type { DeclarationRecord } from '../../ir/declarationRecord.js';
import type { RuleRecord } from '../../ir/ruleRecord.js';
/** @import {BlockRecord, NodeEntry} from '../../ir/blockRecord.js' */
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** A comment or a transparent at-rule: moved writes pass it unchanged. */
export declare const PASS = 0;
/** A rule, a declaration or a conditional group: its writes take effect. */
export declare const WRITES = 1;
/** A barrier at-rule: moved writes may not pass it. */
export declare const BARRIER = 2;
/**
 * @param {DeclarationRecord | RuleRecord | BlockRecord | NodeEntry} entry
 * @return {typeof PASS | typeof WRITES | typeof BARRIER}
 */
export declare function crossingOf(entry: DeclarationRecord | RuleRecord | BlockRecord | NodeEntry): typeof PASS | typeof WRITES | typeof BARRIER;
/**
 * Whether a sibling of the rule list's walk keeps the rules before it from
 * joining the rules after it. The list holds rules only, so a barrier
 * statement is a write no join between rules could check. A declaration the
 * walk visits, outside every rule or in a rule that nests, is one too: CSS
 * Nesting keeps it in source order, between the rules around it.
 *
 * @param {DeclarationRecord | RuleRecord | BlockRecord | NodeEntry} entry not
 * a rule or an at-rule block
 * @return {boolean}
 */
export declare function separatesRules(entry: DeclarationRecord | RuleRecord | BlockRecord | NodeEntry): boolean;
//# sourceMappingURL=crossing.d.ts.map