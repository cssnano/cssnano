import { KEYFRAMES } from '../ir/atRuleKinds.js';
import { AT_RULE_BLOCK } from '../ir/blockRecord.js';

/** @import {ArenaIndex, BlockRecord, NodeEntry} from '../ir/blockRecord.js' */
/** @import {BlockRecords} from '../ir/blockRecords.js' */

/**
 * The context of a declaration is an integer whose bits say where it sits. The
 * bits are added rather than or-ed, since the repository forbids bitwise
 * operators.
 */

/** Inside `@keyframes`, with or without a vendor prefix. */
export const IN_KEYFRAMES = 1;
/** A direct declaration of an `@property` rule. */
export const IN_PROPERTY = 2;
/** A rule directly inside `@keyframes`, with or without a vendor prefix. */
export const KEYFRAME_RULE = 4;
/**
 * Set by the walk on a rule after a default `@namespace`, which makes a
 * universal selector significant there.
 */
export const DEFAULT_NAMESPACE = 8;

/**
 * @param {number} context
 * @param {number} bit one of the context bits
 * @returns {boolean} whether the bit is set
 */
export function hasContextBit(context, bit) {
  return Math.floor(context / bit) % 2 === 1;
}

/**
 * @param {number} context
 * @param {number} bit a context bit that is not yet set in the context
 * @returns {number} the context with the bit set
 */
export function withBit(context, bit) {
  return hasContextBit(context, bit) ? context : context + bit;
}

/**
 * The bits that a rule or at-rule gets from the context its parent passes down
 * and from the holder it sits in: the keyframes bit is inherited, and a rule
 * directly inside a keyframes at-rule takes KEYFRAME_RULE.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} index
 * @param {number} parentContext the context of the container that holds it
 * @returns {number}
 */
function inheritedBitsOf(records, index, parentContext) {
  let context = hasContextBit(parentContext, IN_KEYFRAMES) ? IN_KEYFRAMES : 0;
  const parent = records.links.parentOf(index);
  if (parent !== -1) {
    const holder = records.entry(/** @type {ArenaIndex} */ (parent));
    if (holder.kind === AT_RULE_BLOCK && holder.atRuleKind === KEYFRAMES) {
      context = withBit(context, KEYFRAME_RULE);
    }
  }
  return context;
}

/**
 * The bits an at-rule adds from what it is: a keyframes at-rule or an
 * `@property`.
 *
 * @param {BlockRecord | NodeEntry} atRule
 * @param {number} context the bits the at-rule inherits
 * @returns {number}
 */
function withNameBits(atRule, context) {
  let result = context;
  if (atRule.atRuleKind === KEYFRAMES) result = withBit(result, IN_KEYFRAMES);
  if (atRule.name === 'property') result = withBit(result, IN_PROPERTY);
  return result;
}

/**
 * The context of a rule or an at-rule with a block, from the context its parent
 * passes down. The stylesheet is the only container without a parent, and its
 * context is 0.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} index a rule or an at-rule with a block
 * @param {number} parentContext the context of the container that holds it
 * @returns {number}
 */
export function recordContextOf(records, index, parentContext) {
  const entry = records.entry(index);
  const context = inheritedBitsOf(records, index, parentContext);
  if (entry.kind === AT_RULE_BLOCK) {
    const atRule = /** @type {BlockRecord} */ (entry);
    return withNameBits(atRule, context);
  }
  return context;
}

/**
 * The context of an at-rule statement, which holds no container. The record
 * walk gives its prelude the bits the statement would have as a container.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} index an at-rule statement record
 * @param {number} parentContext the context of the container that holds it
 * @returns {number}
 */
export function statementContextOf(records, index, parentContext) {
  const atRule = /** @type {BlockRecord | NodeEntry} */ (records.entry(index));
  return withNameBits(atRule, inheritedBitsOf(records, index, parentContext));
}
