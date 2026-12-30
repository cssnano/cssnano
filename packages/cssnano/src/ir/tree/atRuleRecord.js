import cssnanoUtils from '#utils';
import {
  atRuleKindOf,
  CONDITIONAL_CHAIN,
  LAYER,
  mayPrecedeElse,
} from '../atRuleKinds.js';
import { AT_RULE_BLOCK, BlockRecord, NodeEntry } from '../blockRecord.js';
import { preludeIdOf, writtenPreludeOf } from './preludeList.js';

/** @import {AtRule} from 'postcss' */
/** @import {AT_RULE_STATEMENT} from '../blockRecord.js' */
/** @import {RunContext} from '../../run/runContext.js' */

const { asciiLowerCase, isAnonymousLayer } = cssnanoUtils;

/**
 * The name a record holds: the ASCII-folded name, except that `@CHARSET` keeps
 * its spelling. Browsers read an encoding only from the exact lowercase bytes,
 * so any other case is an ordinary unknown at-rule.
 *
 * @param {string} written
 * @return {string}
 */
export function recordNameOf(written) {
  const folded = asciiLowerCase(written);
  return folded === 'charset' ? written : folded;
}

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
export function atRuleRecord(context, kind, child, space, followedByElse) {
  const { tokenLists } = context;
  const name = recordNameOf(child.name);
  let category = atRuleKindOf(name);
  if (followedByElse && mayPrecedeElse(category, kind === AT_RULE_BLOCK)) {
    category = CONDITIONAL_CHAIN;
  }
  const written = writtenPreludeOf(child, context, space);
  const preludeId = preludeIdOf(child, context, space, written);
  const anonymous =
    category === LAYER && isAnonymousLayer(tokenLists.get(preludeId));
  const before = child.raws.before ?? null;
  const record =
    kind === AT_RULE_BLOCK
      ? new BlockRecord(kind, before, category, name, anonymous, preludeId)
      : new NodeEntry(kind, before, category, name, anonymous, preludeId);
  record.writtenList = preludeId === written ? -1 : written;
  record.afterName = child.raws.afterName ?? null;
  return record;
}
