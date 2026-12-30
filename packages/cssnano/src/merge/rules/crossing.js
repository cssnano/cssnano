import { ROLE_BARRIER, ROLE_TRANSPARENT } from '../../ir/atRuleKinds.js';
import {
  AT_RULE_STATEMENT,
  COMMENT,
  DECLARATION,
  RULE,
} from '../../ir/blockRecord.js';

/** @import {BlockRecord, NodeEntry} from '../../ir/blockRecord.js' */
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */

// What a sibling does to a move past it. The merge asks this of every sibling
// it passes, so the permissions of each at-rule are decided here alone.

/** A comment or a transparent at-rule: moved writes pass it unchanged. */
export const PASS = 0;
/** A rule, a declaration or a conditional group: its writes take effect. */
export const WRITES = 1;
/** A barrier at-rule: moved writes may not pass it. */
export const BARRIER = 2;

/**
 * @param {DeclarationRecord | RuleRecord | BlockRecord | NodeEntry} entry
 * @return {typeof PASS | typeof WRITES | typeof BARRIER}
 */
export function crossingOf(entry) {
  if (entry.kind === RULE || entry.kind === DECLARATION) return WRITES;
  if (entry.kind === COMMENT || entry.role === ROLE_TRANSPARENT) return PASS;
  // A conditional statement or block has a role other than these two: its
  // content cascades as the top level does, so its writes take effect.
  return entry.role === ROLE_BARRIER ? BARRIER : WRITES;
}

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
export function separatesRules(entry) {
  if (entry.kind === DECLARATION) return true;
  return entry.kind === AT_RULE_STATEMENT && crossingOf(entry) === BARRIER;
}
