import cssnanoUtils from '#utils';
import { requiredSupport } from './isFallback.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {ArenaIndex} from '../../ir/blockRecord.js' */

/**
 * A declaration of one block, as the longhand reducers edit it: its text and
 * tokens, the raws a style hack or a clone reads, and what an edit did to it.
 *
 * @typedef {object} DeclarationItem
 * @property {string} prop
 * @property {string} value the text, without the comments PostCSS strips
 * @property {readonly CSSToken[]} tokens the tokens of `value`
 * @property {boolean} important
 * @property {string | undefined} before the raw text before the declaration
 * @property {string | undefined} between the raw text between prop and value
 * @property {string | undefined} importantSpelling the raw `!important`
 * @property {ReadonlySet<string> | null} inheritedSupport the support a clone
 * needed from its source, or `null` for a declaration the author wrote
 * @property {boolean} kept the value as written is empty, holds an important
 * comment or ends in the whitespace after a final backslash, so no reducer
 * edits the declaration or merges across it
 * @property {boolean} removed
 * @property {boolean} rewritten an edit changed the property or the value
 * @property {number} source for a clone, the position of its source; `-1` otherwise
 */

/** The chain entry of a point where a run of declarations ends. */
export const RUN_END = -1;

/**
 * The declarations of one block in chain order, with the run ends among them.
 * The reducers read the items and make their edits through the methods, so
 * every item is addressed by its position: an authored declaration by its place
 * in the chain, a clone by the place it was pushed at. The list keeps the arena
 * index of each authored declaration, so a commit needs no second read.
 */
export class BlockDeclarations {
  /** @type {DeclarationItem[]} */
  #items;
  /** @type {readonly number[]} */
  #chain;
  /** @type {readonly ArenaIndex[]} */
  #indexes;
  /** @type {boolean} */
  #edited = false;

  /**
   * @param {DeclarationItem[]} items the authored declarations, in chain order
   * @param {readonly number[]} chain the positions of `items` in chain order,
   * with `RUN_END` where a run of declarations ends
   * @param {readonly ArenaIndex[]} indexes the arena index of each authored
   * declaration, by position in `items`
   */
  constructor(items, chain, indexes) {
    this.#items = items;
    this.#chain = chain;
    this.#indexes = indexes;
  }

  /**
   * @return {readonly number[]} the positions of the declarations in chain
   * order, with `RUN_END` where a run ends
   */
  get chain() {
    return this.#chain;
  }

  /** @return {readonly ArenaIndex[]} the arena index of each authored declaration, by position */
  get indexes() {
    return this.#indexes;
  }

  /** @return {boolean} whether an edit changed the list since it was read */
  get edited() {
    return this.#edited;
  }

  /** @return {number} the declarations, authored and cloned */
  get length() {
    return this.#items.length;
  }

  /**
   * @param {number} position
   * @return {DeclarationItem}
   */
  at(position) {
    return this.#items[position];
  }

  /**
   * Sets the property and the value of a declaration. Omitting the tokens
   * tokenizes the new value, unless it is the value the item already has. An
   * equal property and value is not an edit: the item and the list stay as
   * they were.
   *
   * @param {number} position
   * @param {string} prop
   * @param {string} value
   * @param {readonly CSSToken[]} [tokens]
   * @return {void}
   */
  rewrite(position, prop, value, tokens) {
    const item = this.#items[position];
    if (prop === item.prop && value === item.value) return;
    this.#edited = true;
    item.prop = prop;
    if (tokens !== undefined) {
      item.tokens = tokens;
    } else if (value !== item.value) {
      item.tokens = cssnanoUtils.tokens(value);
    }
    item.value = value;
    item.rewritten = true;
  }

  /**
   * @param {number} position
   * @return {void}
   */
  remove(position) {
    this.#edited = true;
    this.#items[position].removed = true;
  }

  /**
   * Adds a declaration after the items, to be placed after its source when the
   * block is committed. It takes the source's raws and the support the source
   * required.
   *
   * @param {number} source
   * @param {{ prop: string, value: string, important: boolean }} change
   * @return {number} the position of the clone
   */
  insertClone(source, change) {
    this.#edited = true;
    const from = this.#items[source];
    this.#items.push({
      prop: change.prop,
      value: change.value,
      tokens: cssnanoUtils.tokens(change.value),
      important: change.important,
      before: from.before,
      between: from.between,
      importantSpelling: from.importantSpelling,
      inheritedSupport: requiredSupport(from),
      kept: false,
      removed: false,
      rewritten: true,
      source,
    });
    return this.#items.length - 1;
  }
}
