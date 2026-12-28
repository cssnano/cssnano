import { balancedStructure, tokens } from '../utils/value.js';
import { renumber } from './renumber.js';
import { spliceRanges } from './spliceRanges.js';
import { tokensText } from './tokensText.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @typedef {NonNullable<ReturnType<typeof balancedStructure>>} BalancedTokens */

/**
 * @typedef {{unicodeRangesAllowed?: boolean}} TokenizeMode
 * @typedef {{start: number, end: number, tokens: readonly CSSToken[]}} TokenEdit
 */

/**
 * The working copy of one fold over a declaration value. Reads come from the
 * source text until the first edit. Tokens are built on first use. An edit
 * replaces the list and never writes to the old one, so a list a reader holds
 * never changes, and a caller hands its list over for good. After an edit, each
 * token's positions are its offsets in text().
 */
class ValueBuffer {
  /**
   * The current text: the source until the first edit. Undefined after a
   * token edit until text() needs it.
   * @type {string | undefined}
   */
  #text;
  /**
   * The current tokens: the shared list, else a list built on the first call
   * to tokens() or after an edit. Never mutated.
   * @type {readonly CSSToken[] | undefined}
   */
  #tokens;
  /** @type {BalancedTokens | undefined} */
  #structure;
  #structureFresh = false;
  /** @type {{message: string, plugin: string | undefined}[] | undefined} */
  #warnings;
  /** @type {TokenizeMode | undefined} */
  #mode;
  #edited = false;

  /**
   * @param {string | undefined} source the value as the stylesheet reads it,
   *   or undefined when `shared` gives the value and its text is read from it
   * @param {TokenizeMode} [mode] how the tokenizer reads the value, such as
   *   with `U+` ranges for `unicode-range`
   * @param {readonly CSSToken[]} [shared] tokens that already spell the value,
   *   so tokens() returns them without tokenizing until the first edit
   */
  constructor(source, mode, shared) {
    this.#text = source;
    this.#mode = mode;
    this.#tokens = shared;
  }

  /**
   * The current text. Before any edit this is the source text.
   *
   * @return {string}
   */
  text() {
    this.#text ??= tokensText(this.#tokens ?? []);
    return this.#text;
  }

  /**
   * The current tokens. The list is never mutated, so a reader may keep it
   * across later edits.
   *
   * @return {readonly CSSToken[]}
   */
  tokens() {
    return (this.#tokens ??= tokens(this.text(), this.#mode));
  }

  /**
   * Whether the tokens exist, that is, a reader has read them or an edit has
   * built them. It never tokenizes.
   *
   * @return {boolean}
   */
  isTokenized() {
    return this.#tokens !== undefined;
  }

  /**
   * Whether an edit has changed the buffer. Until then, the source text is
   * the text, so a reader may check it without serializing the tokens.
   *
   * @return {boolean}
   */
  isEdited() {
    return this.#edited;
  }

  /**
   * The bracket structure of the current tokens, or undefined when they are
   * unbalanced.
   *
   * @return {BalancedTokens | undefined}
   */
  structure() {
    if (!this.#structureFresh) {
      this.#structure = balancedStructure(this.tokens());
      this.#structureFresh = true;
    }
    return this.#structure;
  }

  /**
   * Replaces every token with the given list. The buffer takes the list as it
   * is, so the caller does not write to it afterwards. A frozen list needs the
   * positions it has in its own text; any other list is renumbered in place.
   * The buffer's own list changes nothing.
   *
   * @param {readonly CSSToken[]} list
   */
  replaceAll(list) {
    if (list === this.#tokens) return;
    renumber(/** @type {CSSToken[]} */ (list));
    this.#tokens = list;
    this.#text = undefined;
    this.#structureFresh = false;
    this.#edited = true;
  }

  /**
   * Applies several edits in one pass, O(n + m) for n tokens and m replacement
   * tokens. Each edit's indexes refer to the tokens before the call, and the
   * edits are in ascending order without overlap. A space is added where an edit
   * makes two tokens touch that would join, so a caller need not keep its
   * replacement apart.
   *
   * @param {readonly TokenEdit[]} edits
   */
  replaceRanges(edits) {
    if (edits.length === 0) return;
    this.replaceAll(spliceRanges(this.tokens(), edits));
  }

  /**
   * Reports a problem with the value. The host turns each message into a
   * warning on the declaration, tagged with `opts.plugin` when given. The
   * shape matches PostCSS's `Result.warn(text, opts)`.
   *
   * @param {string} message
   * @param {{plugin?: string}} [opts]
   */
  warn(message, opts) {
    if (this.#warnings === undefined) this.#warnings = [];
    this.#warnings.push({ message, plugin: opts?.plugin });
  }

  /**
   * The warnings reported so far, or undefined when there are none.
   *
   * @return {readonly {message: string, plugin: string | undefined}[] | undefined}
   */
  warnings() {
    return this.#warnings;
  }
}

export { ValueBuffer };
