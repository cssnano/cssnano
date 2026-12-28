/** @import {CSSToken} from '@csstools/css-tokenizer' */
import { isTokenFunction, isTokenIdent } from '@csstools/css-tokenizer';
import asciiLowerCase from '../utils/asciiLowerCase.js';
import { isSubstitutionFunction } from '../utils/substitution.js';

/**
 * The index of a token list, which is the id of a selector whose tokens it
 * holds.
 *
 * @typedef {number & {readonly brand: unique symbol}} TokenListId
 */

const REVERT_RULE = 'revert-rule';

/**
 * @param {CSSToken} token
 * @return {boolean} whether the token is the `revert-rule` keyword
 */
function isRevertRule(token) {
  return (
    isTokenIdent(token) &&
    token[4].value.length === REVERT_RULE.length &&
    asciiLowerCase(token[4].value) === REVERT_RULE
  );
}

/**
 * A substitution can give `revert-rule` without spelling it: a custom function
 * through its result, `attr()` through a type, which another substitution can
 * spell. Either may be defined outside the stylesheet, so the value alone
 * decides.
 *
 * @param {string} name a function name, lower-cased
 * @param {boolean} afterAttr whether `attr()` came earlier in the list
 * @return {boolean}
 */
function maySubstituteKeyword(name, afterAttr) {
  if (name.startsWith('--')) return true;
  if (!afterAttr) return false;
  // A nested `attr()` without a type gives a string, which is no type.
  return name === 'type' || (name !== 'attr' && isSubstitutionFunction(name));
}

/**
 * The token lists of one run, each at its index. A selector's id is the index
 * of the list that spells it, so a list is found by its id. Lists are only
 * appended: a list, or a token in one, is never edited once pushed, since many
 * rules share it.
 */
export class TokenLists {
  /** @type {(readonly CSSToken[])[]} */
  #lists = [];
  /**
   * The length of the text each list spells, summed once when it is pushed, so
   * a join reads a length in constant time.
   *
   * @type {number[]}
   */
  #textLengths = [];
  /**
   * Whether the text each list spells holds `/*`, summed once when it is
   * pushed, so a reader asks the text's question without joining the text.
   *
   * @type {boolean[]}
   */
  #commentStarts = [];
  /**
   * Whether each list holds text that a style query compares: a `style()` query,
   * or a custom function, whose arguments a query can test as its parameters.
   *
   * @type {boolean[]}
   */
  #queriedTexts = [];
  /**
   * Whether each list may give the `revert-rule` keyword: it holds it, also
   * inside `var()` or `if()`, or a substitution that may produce it. The fact
   * goes wherever the value goes.
   *
   * @type {boolean[]}
   */
  #revertRules = [];
  #anyMayHoldRevertRule = false;

  /** @return {number} the number of lists pushed so far */
  get length() {
    return this.#lists.length;
  }

  /**
   * @param {readonly CSSToken[]} tokens the tokens of one selector item
   * @return {TokenListId} the index of the list
   */
  push(tokens) {
    let length = 0;
    let commentStart = false;
    let queriedText = false;
    let revertRule = false;
    let attr = false;
    // The last character of the text so far, since `/*` can span two tokens.
    let last = '';
    for (const token of tokens) {
      const text = token[1];
      length += text.length;
      if (isRevertRule(token)) revertRule = true;
      if (isTokenFunction(token)) {
        const name = asciiLowerCase(token[4].value);
        if (maySubstituteKeyword(name, attr)) revertRule = true;
        if (name === 'attr') attr = true;
        if (name === 'style' || name.startsWith('--')) queriedText = true;
      }
      if (text.length === 0) continue;
      if (text.includes('/*') || (last === '/' && text[0] === '*')) {
        commentStart = true;
      }
      last = text[text.length - 1];
    }
    this.#textLengths.push(length);
    this.#commentStarts.push(commentStart);
    this.#queriedTexts.push(queriedText);
    this.#revertRules.push(revertRule);
    if (revertRule) this.#anyMayHoldRevertRule = true;
    return /** @type {TokenListId} */ (this.#lists.push(tokens) - 1);
  }

  /**
   * @param {TokenListId} index an index that `push` returned
   * @return {number} the length of the text the list spells
   */
  textLength(index) {
    return this.#textLengths[index];
  }

  /**
   * @param {TokenListId} index an index that `push` returned
   * @return {boolean} whether the text the list spells holds `/*`
   */
  holdsCommentStart(index) {
    return this.#commentStarts[index];
  }

  /**
   * @param {TokenListId} index an index that `push` returned
   * @return {boolean} whether the list holds text that a style query compares
   */
  holdsQueriedText(index) {
    return this.#queriedTexts[index];
  }

  /**
   * @param {TokenListId} index an index that `push` returned
   * @return {boolean} whether the list may give the `revert-rule` keyword
   */
  mayHoldRevertRule(index) {
    return this.#revertRules[index];
  }

  /** @return {boolean} whether any list pushed so far may give `revert-rule` */
  get anyMayHoldRevertRule() {
    return this.#anyMayHoldRevertRule;
  }

  /**
   * @param {TokenListId} index an index that `push` returned
   * @return {readonly CSSToken[]}
   */
  get(index) {
    return this.#lists[index];
  }
}
