import cssnanoUtils from '#utils';
import { CONDITIONAL_CHAIN } from '../atRuleKinds.js';
import { AT_RULE_BLOCK, COMMENT } from '../blockRecord.js';

/** @import {ChildNode} from 'postcss' */
/** @import {BlockRecords} from '../blockRecords.js' */
/** @import {ArenaIndex} from '../blockRecord.js' */

const { asciiLowerCase } = cssnanoUtils;

/**
 * Whether the next sibling, comments aside, is an `@else`. It reads by
 * position, since PostCSS's `next()` searches the siblings.
 *
 * @param {readonly ChildNode[]} siblings
 * @param {number} position the node's place among them
 * @return {boolean}
 */
export function isFollowedByElse(siblings, position) {
  let next = position + 1;
  while (siblings[next]?.type === 'comment') next++;
  const node = siblings[next];
  return node?.type === 'atrule' && asciiLowerCase(node.name) === 'else';
}

/**
 * Whether an `@else` placed next in a container would continue no chain, so
 * it is invalid: only comments may stand between it and the group.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} container
 * @param {ReadonlySet<ArenaIndex>} misplaced the entries already known to be ignored
 * @return {boolean}
 */
export function isMisplacedElse(records, container, misplaced) {
  const { links } = records;
  let previous = links.lastChild(container);
  while (previous !== -1 && records.entry(previous).kind === COMMENT) {
    previous = links.prevSibling(previous);
  }
  if (previous === -1 || misplaced.has(previous)) return true;
  const entry = records.entry(previous);
  return !(
    entry.kind === AT_RULE_BLOCK && entry.atRuleKind === CONDITIONAL_CHAIN
  );
}
