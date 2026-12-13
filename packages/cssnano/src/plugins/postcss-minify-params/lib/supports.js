import cssnanoUtils from '#utils';
import {
  decoded,
  previousSignificantIndex,
  skipTrivia,
  TokenType,
} from './tokenUtils.js';

const { isTrivia } = cssnanoUtils;

/** @import {TokenEdit} from '../../../values/valueBuffer.js' */
/** @import {Ancestry} from './whitespace.js' */

/** @typedef {Exclude<ReturnType<typeof cssnanoUtils.balancedTokens>, undefined>} Structure */
/** @typedef {Structure['tokens']} Tokens */

const operators = new Set(['and', 'or']);

/**
 * The keyword an identifier token spells, lowercased, or undefined when the
 * token is not an identifier.
 *
 * @param {Tokens} input
 * @param {number} index
 * @return {string|undefined}
 */
function keyword(input, index) {
  if (input[index]?.[0] !== TokenType.Ident) return undefined;
  return String(decoded(input[index])).toLowerCase();
}

/**
 * What a parenthesised group holds at its own level: the `and`/`or`
 * operators between its units, whether a `not` opens it, and whether the
 * whole content is one nested group. A group holding anything else at its
 * own level, such as a feature's name and value, is marked as other, and
 * its parentheses are never redundant.
 *
 * @param {Structure} structure
 * @param {Ancestry} ancestry
 * @param {number} open
 * @param {number} close
 * @return {{ops: Set<string>, not: boolean, singleGroup: boolean, other: boolean}}
 */
function groupContent(structure, ancestry, open, close) {
  const input = structure.tokens;
  const content = {
    ops: new Set(),
    not: false,
    singleGroup: false,
    other: false,
  };
  let units = 0;
  let firstUnit = -1;
  let lastUnitEnd = -1;
  for (
    let i = skipTrivia(input, open + 1);
    i < close;
    i = skipTrivia(input, i + 1)
  ) {
    if (ancestry.parents[i] !== open) continue;
    const type = input[i][0];
    const word = keyword(input, i);
    if (word !== undefined && operators.has(word)) {
      content.ops.add(word);
    } else if (word === 'not' && units === 0 && content.ops.size === 0) {
      content.not = true;
    } else if (type === TokenType.OpenParen || type === TokenType.Function) {
      units++;
      if (firstUnit < 0) firstUnit = i;
      lastUnitEnd = /** @type {number} */ (structure.endForOpening(i));
      i = lastUnitEnd;
    } else {
      content.other = true;
    }
  }
  content.singleGroup =
    units === 1 &&
    content.ops.size === 0 &&
    !content.not &&
    !content.other &&
    input[firstUnit][0] === TokenType.OpenParen &&
    skipTrivia(input, lastUnitEnd + 1) >= close;
  return content;
}

/**
 * The nearest enclosing group that is not being removed, or undefined at
 * the top level of the prelude.
 *
 * @param {Ancestry} ancestry
 * @param {Set<number>} removed
 * @param {number} index
 * @return {number|undefined}
 */
function effectiveParent(ancestry, removed, index) {
  let parent = ancestry.parents[index];
  while (parent !== undefined && removed.has(parent)) {
    parent = ancestry.parents[parent];
  }
  return parent;
}

/**
 * Whether the significant token before a group, ignoring trivia and the
 * parentheses of groups already being removed, is `not`.
 *
 * @param {Tokens} input
 * @param {Set<number>} removed
 * @param {Set<number>} removedCloses
 * @param {number} open
 * @return {boolean}
 */
function precededByNot(input, removed, removedCloses, open) {
  let index = previousSignificantIndex(input, open - 1);
  while (removed.has(index) || removedCloses.has(index)) {
    index = previousSignificantIndex(input, index - 1);
  }
  return keyword(input, index) === 'not';
}

/**
 * The `and`/`or` operators at the level a group will sit at once the
 * groups already chosen for removal are gone, and whether anything else
 * significant sits at that level outside the group.
 *
 * @param {Structure} structure
 * @param {Ancestry} ancestry
 * @param {Set<number>} removed
 * @param {number} open
 * @param {number} close
 * @param {number|undefined} parent
 * @return {{ops: Set<string>, alone: boolean}}
 */
function levelContext(structure, ancestry, removed, open, close, parent) {
  const input = structure.tokens;
  const ops = new Set();
  let alone = true;
  for (let i = 0; i < input.length; i++) {
    if (i >= open && i <= close) continue;
    if (isTrivia(input[i]) || removed.has(i)) continue;
    if (effectiveParent(ancestry, removed, i) !== parent) continue;
    const word = keyword(input, i);
    if (word !== undefined && operators.has(word)) {
      ops.add(word);
      alone = false;
    } else if (word !== 'not') {
      alone = false;
    }
  }
  return { ops, alone };
}

/**
 * Drops parentheses in an `@supports` prelude that the grammar does not
 * need: around a single nested group, around a chain joined by the same
 * operator as the chain it sits in, and around a whole condition. A group
 * after `not` keeps its parentheses when its content is a chain, because
 * `not (a) or (b)` is not a valid condition, and a feature such as
 * `(display: grid)` always keeps its own.
 *
 * @param {Structure} structure
 * @param {Ancestry} ancestry
 * @param {TokenEdit[]} changes
 * @return {void}
 */
export function dropRedundantSupportsParens(structure, ancestry, changes) {
  const input = structure.tokens;
  /** @type {Set<number>} */
  const removed = new Set();
  /** @type {Set<number>} */
  const removedCloses = new Set();
  // Outermost groups first, so a nested group is judged in the context it
  // will actually sit in once its ancestors' parentheses are gone.
  for (let open = 0; open < input.length; open++) {
    if (input[open][0] !== TokenType.OpenParen || !ancestry.plainGroups[open]) {
      continue;
    }
    const close = /** @type {number} */ (structure.endForOpening(open));
    const content = groupContent(structure, ancestry, open, close);
    if (content.other) continue;
    let drop = content.singleGroup;
    if (!drop && (content.ops.size > 0 || content.not)) {
      const parent = effectiveParent(ancestry, removed, open);
      const { ops: siblingOps, alone } = levelContext(
        structure,
        ancestry,
        removed,
        open,
        close,
        parent
      );
      const afterNot = precededByNot(input, removed, removedCloses, open);
      if (!afterNot && content.ops.size <= 1) {
        drop =
          alone ||
          (content.ops.size === 1 &&
            siblingOps.size === 1 &&
            siblingOps.has([...content.ops][0]));
      }
    }
    if (!drop) continue;
    removed.add(open);
    removedCloses.add(close);
    changes.push(
      { start: open, end: open + 1, tokens: [] },
      { start: close, end: close + 1, tokens: [] }
    );
  }
}
