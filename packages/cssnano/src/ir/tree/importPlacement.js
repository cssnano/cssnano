/**
 * A browser ignores an `@import` or `@namespace` that follows a rule it
 * accepts. Only a few rules are accepted by every browser; after any other,
 * removing or merging a rule could change whether the at-rule applies.
 */
import cssnanoUtils from '#utils';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {AtRule, ChildNode} from 'postcss' */

const { asciiLowerCase, decoded, TokenType } = cssnanoUtils;

/** Not an `@import` or `@namespace`, or one that every browser applies. */
export const APPLIES = 0;
/** An `@import` or `@namespace` that every browser ignores. */
export const IGNORED = 1;
/** An `@import` or `@namespace` that a browser may apply or ignore. */
export const UNCERTAIN = 2;

/**
 * @param {readonly CSSToken[]} tokens
 * @return {CSSToken[]} the tokens without comments and outer whitespace
 */
function significantTokens(tokens) {
  const parts = tokens.filter(([type]) => type !== TokenType.Comment);
  let start = 0;
  let end = parts.length;
  while (parts[start]?.[0] === TokenType.Whitespace) start++;
  while (end > start && parts[end - 1][0] === TokenType.Whitespace) end--;
  return parts.slice(start, end);
}

/**
 * Whether a selector list is `*`, `:root`, or one type or class selector.
 *
 * @param {readonly CSSToken[]} selector
 * @return {boolean}
 */
function isCertainSelector(selector) {
  const [first, second, ...rest] = significantTokens(selector);
  if (first === undefined || rest.length > 0) return false;
  if (second === undefined) {
    return (
      first[0] === TokenType.Ident ||
      (first[0] === TokenType.Delim && first[1] === '*')
    );
  }
  if (second[0] !== TokenType.Ident) return false;
  if (first[0] === TokenType.Delim) return first[1] === '.';
  return (
    first[0] === TokenType.Colon && asciiLowerCase(decoded(second)) === 'root'
  );
}

/**
 * Whether a `@namespace` prelude names its namespace with a string or a URL.
 *
 * @param {readonly CSSToken[]} prelude
 * @return {boolean}
 */
function namesNamespace(prelude) {
  const parts = significantTokens(prelude).filter(
    ([type]) => type !== TokenType.Whitespace
  );
  const at = parts[0]?.[0] === TokenType.Ident ? 1 : 0;
  const url = parts[at];
  if (url === undefined) return false;
  const [type] = url;
  if (type === TokenType.String || type === TokenType.URL) {
    return parts.length === at + 1;
  }
  return (
    type === TokenType.Function &&
    asciiLowerCase(decoded(url)) === 'url' &&
    parts[at + 1]?.[0] === TokenType.String &&
    parts[at + 2]?.[0] === TokenType.CloseParen &&
    parts.length === at + 3
  );
}

/**
 * Reads the top-level nodes of a style sheet in order, and judges each
 * `@import` and `@namespace` by the nodes before it.
 */
export class ImportPlacement {
  /** Whether a later `@import` is ignored in every browser. */
  importIgnored = false;
  /** Whether a later `@namespace` is ignored in every browser. */
  namespaceIgnored = false;
  /** Whether a node that some browsers reject precedes. */
  #uncertain = false;
  /** Whether such a node precedes that only an `@import` has to mind. */
  #uncertainImport = false;
  #imported = false;
  /** Whether a stray token starts a rule that runs to the next block. */
  #stray = false;

  /**
   * @param {ChildNode} node the next top-level node
   * @param {readonly CSSToken[]} head the tokens of its selector or prelude
   * @param {boolean} block whether it has a block
   * @return {typeof APPLIES | typeof IGNORED | typeof UNCERTAIN}
   */
  read(node, head, block) {
    const stray = this.#readStray(node, block);
    if (node.type === 'comment') return APPLIES;
    const name = node.type === 'atrule' ? asciiLowerCase(node.name) : '';
    const placed = name === 'import' || name === 'namespace';
    const settled = this.importIgnored && this.namespaceIgnored;
    // Never removed: the stray token would then take the next rule instead.
    if (stray) {
      this.#uncertain = true;
      return placed && !settled ? UNCERTAIN : APPLIES;
    }
    if (name === 'import') return this.#readImport();
    if (name === 'namespace') return this.#readNamespace(head, block);
    // Nothing that follows changes the verdicts.
    if (settled) return APPLIES;
    if (node.type === 'rule') this.#count(isCertainSelector(head));
    else if (node.type === 'decl') this.#count(false);
    else this.#countAtRule(/** @type {AtRule} */ (node), name, head, block);
    return APPLIES;
  }

  /**
   * @param {ChildNode} node
   * @param {boolean} block
   * @return {boolean} whether a stray semicolon or declaration takes the node
   *   into an invalid rule
   */
  #readStray(node, block) {
    const stray = this.#stray || (node.raws.before ?? '').includes(';');
    if (node.type === 'comment') {
      this.#stray = stray;
    } else {
      this.#stray =
        ((stray || node.type === 'decl') && !block) ||
        (node.type === 'rule' && node.raws.ownSemicolon !== undefined);
    }
    return stray;
  }

  /** @return {typeof APPLIES | typeof IGNORED | typeof UNCERTAIN} */
  #readImport() {
    if (this.importIgnored) return IGNORED;
    this.#imported = true;
    return this.#uncertain || this.#uncertainImport ? UNCERTAIN : APPLIES;
  }

  /**
   * @param {readonly CSSToken[]} prelude
   * @param {boolean} block
   * @return {typeof APPLIES | typeof IGNORED | typeof UNCERTAIN}
   */
  #readNamespace(prelude, block) {
    if (this.namespaceIgnored) return IGNORED;
    if (!block && namesNamespace(prelude)) this.importIgnored = true;
    else this.#uncertainImport = true;
    return this.#uncertain ? UNCERTAIN : APPLIES;
  }

  /**
   * @param {boolean} certain whether every browser accepts the node
   */
  #count(certain) {
    if (certain) {
      this.importIgnored = true;
      this.namespaceIgnored = true;
    } else {
      this.#uncertain = true;
    }
  }

  /**
   * @param {AtRule} node an at-rule other than `@import` and `@namespace`
   * @param {string} name its folded name
   * @param {readonly CSSToken[]} prelude
   * @param {boolean} block whether it has a block
   */
  #countAtRule(node, name, prelude, block) {
    // A browser reads an encoding only from the lowercase spelling.
    if (!block && node.name === 'charset') return;
    if (!block && name === 'layer') {
      // Between two `@import` rules it makes the second one invalid, in the
      // browsers that know layers.
      if (this.#imported) this.#uncertainImport = true;
      return;
    }
    this.#count(
      block &&
        (name === 'media' ||
          ((name === 'font-face' || name === 'page') &&
            significantTokens(prelude).length === 0))
    );
  }
}
