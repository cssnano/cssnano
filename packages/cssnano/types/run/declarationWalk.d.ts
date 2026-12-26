import type { ArenaIndex } from '../ir/blockRecord.js';
import type { BlockRecords } from '../ir/blockRecords.js';
import type { RunContext } from './runContext.js';
import type { CommentState } from './comments/commentState.js';
import type { PlanEntry } from './plan.js';
import type { Stage } from './host.js';
import type { StyleQueries } from './styleQueries.js';
export type DeclarationPlans = {
    /**
     * in pipeline order
     */
    stages: readonly Stage[];
    /**
     * the plan of each property name as written
     */
    properties: Map<string, PlanEntry>;
    /**
     * the same for the values that a style query compares
     */
    queriedProperties: Map<string, PlanEntry>;
    /**
     * the style queries of the stylesheet, which the walk fills in
     */
    styleQueries: StyleQueries;
    /**
     * the plan of the selectors of the rules
     */
    selectors: PlanEntry;
    /**
     * the plan of each at-rule name, as folded
     */
    atRules: Map<string, PlanEntry>;
    /**
     * the comment removal, or null when no stage removes comments
     */
    comments: CommentState | null;
    /**
     * whether normalizeWhitespace is on, which strips the stray semicolons
     */
    normalizeWhitespace: boolean;
};
/** @import {ArenaIndex} from '../ir/blockRecord.js' */
/** @import {DeclarationRecord} from '../ir/declarationRecord.js' */
/** @import {RuleRecord} from '../ir/ruleRecord.js' */
/** @import {BlockRecord} from '../ir/blockRecord.js' */
/** @import {TokenListId} from '../ir/tokenLists.js' */
/** @import {BlockRecords} from '../ir/blockRecords.js' */
/** @import {RunContext} from './runContext.js' */
/** @import {CommentState} from './comments/commentState.js' */
/** @import {PlanEntry} from './plan.js' */
/** @import {Stage} from './host.js' */
/** @import {StyleQueries} from './styleQueries.js' */
/**
 * What the record walk applies to the declarations and rules of one stylesheet:
 * the stages, the plan of each property seen so far, the plan of the selectors,
 * the comment removal, and whether whitespace is normalized.
 * @typedef {object} DeclarationPlans
 * @property {readonly Stage[]} stages in pipeline order
 * @property {Map<string, PlanEntry>} properties the plan of each property name as written
 * @property {Map<string, PlanEntry>} queriedProperties the same for the values that a style query compares
 * @property {StyleQueries} styleQueries the style queries of the stylesheet, which the walk fills in
 * @property {PlanEntry} selectors the plan of the selectors of the rules
 * @property {Map<string, PlanEntry>} atRules the plan of each at-rule name, as folded
 * @property {CommentState | null} comments the comment removal, or null when no stage removes comments
 * @property {boolean} normalizeWhitespace whether normalizeWhitespace is on, which strips the stray semicolons
 */
/**
 * @param {readonly Stage[]} stages in pipeline order
 * @param {boolean} normalizeWhitespace
 * @param {CommentState | null} comments
 * @returns {DeclarationPlans}
 */
export declare function declarationPlansOf(stages: readonly Stage[], normalizeWhitespace: boolean, comments: CommentState | null): DeclarationPlans;
/**
 * The declaration part of a walk that has no stages: the character an escape
 * at the end of its block takes, which the merge must not leave behind when it
 * moves the declaration.
 *
 * @param {BlockRecords} records
 * @param {RunContext} run
 * @param {ArenaIndex} index the declaration's index
 */
export declare function keepBlockEscape(records: BlockRecords, run: RunContext, index: ArenaIndex): void;
/**
 * Keeps the whitespace character that a comment held before its removal, when
 * the comment follows a declaration that ends in a backslash. PostCSS keeps
 * that character in the comment's raw before, so the removal would leave the
 * escape to take the next comment or the `}`. The character moves into the
 * value, and a last comment's remaining whitespace into the block's after raw,
 * as `withBlockEscape` does for a declaration.
 *
 * @param {BlockRecords} records
 * @param {RunContext} run
 * @param {ArenaIndex} index a comment, before it is removed
 */
export declare function keepCommentNewlineEscape(records: BlockRecords, run: RunContext, index: ArenaIndex): void;
/**
 * Runs the declaration part of the walk over one declaration record, in
 * document order: its stray semicolon, its comments, the character an escape
 * at the end of its block takes, then its value's fold. A value is written
 * only when its id changes, so a declaration no stage or comment removal
 * changed stays unmarked.
 *
 * @param {DeclarationPlans} plans
 * @param {BlockRecords} records
 * @param {RunContext} run
 * @param {number} context the context of the container that holds the declaration
 * @param {ArenaIndex} index the declaration's index
 */
export declare function visitDeclaration(plans: DeclarationPlans, records: BlockRecords, run: RunContext, context: number, index: ArenaIndex): void;
//# sourceMappingURL=declarationWalk.d.ts.map