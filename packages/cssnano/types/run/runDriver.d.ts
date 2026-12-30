import type { Result, Root } from 'postcss';
import type { BlockRecords } from '../ir/blockRecords.js';
import type { NodeTable } from '../ir/tree/nodeTable.js';
import type { RunContext } from './runContext.js';
export type RunState = {
    records: BlockRecords;
    nodes: NodeTable;
    context: RunContext;
    misplaced?: ReadonlySet<import('../ir/blockRecord.js').ArenaIndex>;
    uncertain?: import('postcss').AtRule;
};
/** @import {Result, Root} from 'postcss' */
/** @import {BlockRecords} from '../ir/blockRecords.js' */
/** @import {NodeTable} from '../ir/tree/nodeTable.js' */
/** @import {RunContext} from './runContext.js' */
/**
 * A run between its build and its end: the records, their nodes, the run's
 * context, and what the build learned about ignored at-rules, as
 * `buildRecords` returns it.
 *
 * @typedef {{records: BlockRecords, nodes: NodeTable, context: RunContext, misplaced?: ReadonlySet<import('../ir/blockRecord.js').ArenaIndex>, uncertain?: import('postcss').AtRule}} RunState
 */
/**
 * Builds the records of a stylesheet from its tree.
 *
 * @param {Root} css
 * @param {RunContext} context
 * @return {RunState}
 */
declare function build(css: Root, context: RunContext): RunState;
/**
 * Ends a run: writes the records back, checks them against the tree, and gives
 * the result its messages in the order they were appended: warnings through
 * `warn`, the rest pushed to `messages`.
 *
 * @param {RunState} state
 * @param {{browsers: readonly string[], folded: boolean, normalizeNames: boolean, result?: Result}} end
 *   the browser targets, whether the run folded the summaries, whether at-rule names are
 *   lowercased, and the result
 *   whose messages the run pushes to; a run whose transforms append none has no result to give
 * @return {void}
 */
declare function end(state: RunState, { browsers, folded, normalizeNames, result }: {
    browsers: readonly string[];
    folded: boolean;
    normalizeNames: boolean;
    result?: Result;
}): void;
/**
 * The build and the end of a run, as the host calls them around the transforms.
 * An object, so a test can count the calls.
 */
export declare const runDriver: {
    build: typeof build;
    end: typeof end;
};
export {};
//# sourceMappingURL=runDriver.d.ts.map