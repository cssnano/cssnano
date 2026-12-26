import cssnanoUtils from '#utils';
import { knownFunctions } from './slots.js';
import { identifierWithText } from '../../../values/tokenConstructors.js';

const { TokenType } = cssnanoUtils;

/** @typedef {import('@csstools/css-tokenizer').CSSToken} CSSToken */
/** @import {TokenEdit} from '../../../values/valueBuffer.js' */
/** @type {(value: string) => CSSToken[]} */
const sharedTokens = cssnanoUtils.tokens;

// Treat var()/env()/attr() as opaque: they take whole declaration values,
// so their contents may name anything.
const SUBSTITUTION_FUNCTIONS = new Set(['var', 'env', 'attr']);

// Read-only: `tokenPosition` only calls `get` on it.
const NO_FUNCTIONS = new Map();

/**
 * Describe where a token sits in a value: an identifier is `bare` at the
 * value's top level, `bracketed` in a line-name list, `argument` in a slot
 * the function map names, or `nested` anywhere else. Any other token kind is
 * `other`, or `nested` inside a substitution function.
 *
 * @typedef {'bare' | 'bracketed' | 'argument' | 'nested' | 'other'} TokenPosition
 */

/**
 * @typedef {{arguments?: number[], index: number, close: string, name?: string, substitution?: boolean}} Frame
 */

/**
 * Track a value's open brackets and substitution-function frames, to test in
 * O(1) whether a token sits inside substituted text.
 *
 * @typedef {{frames: Frame[], substitutions: number}} Walk
 */

/**
 * Advance the walk past a token and return its position.
 *
 * @param {CSSToken} token
 * @param {Map<string, number[]>} functions
 * @param {Walk} walk
 * @return {TokenPosition}
 */
function tokenPosition(token, functions, walk) {
  const type = token[0];
  const frame = walk.frames.at(-1);
  if (type === TokenType.Function) {
    const name = token[1].slice(0, -1).toLowerCase();
    const substitution = SUBSTITUTION_FUNCTIONS.has(name);
    if (substitution) walk.substitutions++;
    walk.frames.push({
      arguments: functions.get(name),
      index: 0,
      close: TokenType.CloseParen,
      name,
      substitution,
    });
  } else if (type === TokenType.OpenParen) {
    walk.frames.push({ index: 0, close: TokenType.CloseParen });
  } else if (type === TokenType.OpenSquare) {
    walk.frames.push({ index: 0, close: TokenType.CloseSquare });
  } else if (type === TokenType.OpenCurly) {
    walk.frames.push({ index: 0, close: TokenType.CloseCurly });
  } else if (type === frame?.close) {
    if (frame.substitution) walk.substitutions--;
    walk.frames.pop();
  } else if (type === TokenType.Comma && frame) {
    frame.index++;
  } else if (type === TokenType.Ident) {
    // Treat a name inside substituted text as `nested`.
    if (walk.substitutions > 0) return 'nested';
    if (frame === undefined) return 'bare';
    // Treat names in a bracketed line-name list as `bracketed` whatever
    // function wraps the list.
    if (frame.close === TokenType.CloseSquare) return 'bracketed';
    return frame.arguments?.includes(frame.index) ? 'argument' : 'nested';
  } else if (walk.substitutions > 0) {
    // Treat substituted text as `nested`: it is written where it is used.
    return 'nested';
  }
  return 'other';
}

/**
 * The identifier token that spells an encoded name as the encoder wrote it,
 * so the token keeps that text even when the encoder's output is not an
 * identifier the tokenizer would read back.
 *
 * @param {string} name
 * @return {CSSToken}
 */
function encodedIdent(name) {
  return identifierWithText(name, name);
}

/**
 * Return the token that names an at-rule, such as the identifier or the string
 * of `@keyframes`, ignoring the whitespace and comments around it.
 *
 * @param {readonly CSSToken[]} parsedTokens the tokens of the prelude
 * @return {import('@csstools/css-tokenizer').TokenIdent | import('@csstools/css-tokenizer').TokenString | undefined}
 */
function atRuleNameToken(parsedTokens) {
  for (const token of parsedTokens) {
    if (token[0] === TokenType.Ident || token[0] === TokenType.String) {
      return token;
    }
    if (token[0] !== TokenType.Whitespace && token[0] !== TokenType.Comment) {
      return undefined;
    }
  }
  return undefined;
}

/**
 * Walk a value's tokens in source order; each token's position tells where it
 * sits.
 *
 * @param {readonly CSSToken[]} parsedTokens
 * @param {(token: CSSToken, position: TokenPosition, index: number) => void} callback
 * @param {Map<string, number[]>} [functions]
 */
function walkTokens(parsedTokens, callback, functions = NO_FUNCTIONS) {
  /** @type {Walk} */
  const walk = { frames: [], substitutions: 0 };
  for (let index = 0; index < parsedTokens.length; index++) {
    const token = parsedTokens[index];
    callback(token, tokenPosition(token, functions, walk), index);
  }
}

/**
 * Collect the edits that swap tokens for the tokens a callback returns.
 *
 * @param {readonly CSSToken[]} parsedTokens
 * @param {(token: CSSToken, position: TokenPosition) => CSSToken | undefined} callback
 * @param {Map<string, number[]>} [functions]
 * @return {TokenEdit[]}
 */
function tokenEdits(parsedTokens, callback, functions) {
  /** @type {TokenEdit[]} */
  const edits = [];
  walkTokens(
    parsedTokens,
    (token, position, index) => {
      const replacement = callback(token, position);
      if (replacement !== undefined) {
        edits.push({ start: index, end: index + 1, tokens: [replacement] });
      }
    },
    functions
  );
  return edits;
}

/**
 * Collect into a set the identifiers a value names from positions no grammar
 * defines. Leave those names unrenamed.
 *
 * @param {readonly CSSToken[]} parsedTokens
 * @param {Set<string>} into
 */
function collectOpaqueIdents(parsedTokens, into) {
  walkTokens(
    parsedTokens,
    (token, position) => {
      if (token[0] === TokenType.Ident && position === 'nested') {
        into.add(token[4].value);
      }
    },
    knownFunctions
  );
}

/**
 * Tell whether renaming would join two unrelated names: a new name equals a
 * seen name that keeps its spelling.
 *
 * @param {Set<string>} renamed the names to be renamed
 * @param {Map<string, string>} cache their new names
 * @param {Set<string>} seen the names the stylesheet spells
 * @return {boolean}
 */
function takesKeptName(renamed, cache, seen) {
  for (const name of renamed) {
    const encoded = /** @type {string} */ (cache.get(name));
    if (seen.has(encoded) && !renamed.has(encoded)) return true;
  }
  return false;
}

export {
  TokenType,
  atRuleNameToken,
  collectOpaqueIdents,
  encodedIdent,
  sharedTokens as tokens,
  takesKeptName,
  tokenEdits,
  walkTokens,
};
