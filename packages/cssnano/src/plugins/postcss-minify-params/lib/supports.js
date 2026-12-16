import { decoded, TokenType, isTrivia } from './tokenUtils.js';

/** @import {BalancedTokens} from './transform.js' */
/** @import {TokenEdit} from '../../../values/valueBuffer.js' */

/**
 * The content of one parenthesised group, or of the whole prelude.
 *
 * @typedef {object} Level
 * @property {number} open
 * @property {Level} [parent]
 * @property {string} [operator] the `and`, `or` or `not` that applies here
 * @property {boolean} complete whether the last operator has its operand
 * @property {boolean} valid whether the content is a supports condition
 */

/**
 * Reads the next `and`, `or` or `not` of a condition.
 *
 * @param {Level} level
 * @param {string} word
 * @return {void}
 */
function readOperator(level, word) {
  const negation = word === 'not';
  if (
    (!negation && word !== 'and' && word !== 'or') ||
    level.complete === negation ||
    (level.operator !== undefined && (negation || level.operator !== word))
  )
    level.valid = false;
  level.operator = word;
  level.complete = false;
}

/**
 * The levels of a prelude, each one after the level around it.
 *
 * @param {BalancedTokens} structure
 * @return {Level[]}
 */
function conditionLevels(structure) {
  const { tokens } = structure;
  /** @type {Level} */
  let level = { open: -1, complete: false, valid: true };
  const levels = [level];
  for (let i = 0; i < tokens.length; i++) {
    const type = tokens[i][0];
    if (isTrivia(tokens[i])) continue;
    if (type === TokenType.CloseParen) {
      level.valid &&= level.complete;
      level = /** @type {Level} */ (level.parent);
    } else if (type === TokenType.Ident) {
      readOperator(level, decoded(tokens[i]).toLowerCase());
    } else if (type === TokenType.OpenParen) {
      if (level.complete) level.valid = false;
      level.complete = true;
      level = { open: i, parent: level, complete: false, valid: true };
      levels.push(level);
    } else {
      level.valid = false;
      i = structure.endForOpening(i) ?? i;
    }
  }
  levels[0].valid &&= levels[0].complete;
  return levels;
}

/**
 * Drops the parentheses in an `@supports` prelude around a single operand, a
 * whole condition, or a chain inside a chain of the same operator. Content
 * that is not a valid condition is left as written.
 *
 * @param {BalancedTokens} structure
 * @param {TokenEdit[]} changes
 * @return {void}
 */
export function dropRedundantSupportsParens(structure, changes) {
  for (const level of conditionLevels(structure)) {
    const { open, parent, operator } = level;
    if (!parent) continue;
    // Nothing inside an invalid condition is a condition either.
    level.valid &&= parent.valid;
    if (!level.valid) continue;
    const outer = parent.operator;
    if (
      operator !== undefined &&
      outer !== undefined &&
      (operator !== outer || operator === 'not')
    )
      continue;
    // The content now belongs to the surrounding condition.
    level.operator = operator ?? outer;
    const close = /** @type {number} */ (structure.endForOpening(open));
    changes.push(
      { start: open, end: open + 1, tokens: [] },
      { start: close, end: close + 1, tokens: [] }
    );
  }
}
