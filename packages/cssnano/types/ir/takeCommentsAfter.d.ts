import type { ArenaIndex } from './blockRecord.js';
import type { BlockRecords } from './blockRecords.js';
import type { RunContext } from '../run/runContext.js';
/** @import {ArenaIndex, BlockRecord, NodeEntry} from './blockRecord.js' */
/** @import {BlockRecords} from './blockRecords.js' */
/** @import {DeclarationRecord} from './declarationRecord.js' */
/** @import {RuleRecord} from './ruleRecord.js' */
/** @import {RunContext} from '../run/runContext.js' */
/**
 * PostCSS gives the comments at the end of a value as nodes of their own when
 * no semicolon ends the value, but a browser compares them with the rest of
 * kept text. This moves such comments into the value; any other declaration is
 * left alone.
 *
 * @param {BlockRecords} records
 * @param {RunContext} run
 * @param {ArenaIndex} index the index of a declaration that a comment follows
 */
export declare function takeCommentsAfter(records: BlockRecords, run: RunContext, index: ArenaIndex): void;
//# sourceMappingURL=takeCommentsAfter.d.ts.map