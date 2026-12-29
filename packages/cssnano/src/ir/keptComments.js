import { TokenType } from '@csstools/css-tokenizer';
import cssnanoUtils from '#utils';
import { endsInHexEscape } from '../values/touchingTokens.js';
import { propertyNameKey } from './propertyName.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {TokenLists, TokenListId} from './tokenLists.js' */

/*
 * Which comments of a value must stay. The build, the walk and the consistency
 * checks all ask here, so that they agree on what a value is.
 */

/**
 * Whether a style query or a script can compare the value of a property as
 * text: that of a custom property, or a descriptor that can give one its value.
 *
 * @param {string} name a property name key
 * @returns {boolean}
 */
export function isCustomValueName(name) {
  return name.startsWith('--') || name === 'initial-value' || name === 'result';
}

/**
 * Whether a browser compares a value as text, comments included.
 *
 * @param {TokenLists} tokenLists
 * @param {TokenListId} list the id of the value
 * @param {string} prop the property as written
 * @returns {boolean}
 */
export function isKeptText(tokenLists, list, prop) {
  return (
    tokenLists.holdsQueriedText(list) ||
    isCustomValueName(propertyNameKey(prop))
  );
}

/**
 * @param {string} raw the text of a comment token
 * @returns {boolean} whether the comment runs to the end of its text
 */
export function isUnclosedComment(raw) {
  // `/*/` is unclosed too: its `*` cannot serve both ends.
  return raw.length < 4 || !raw.endsWith('*/');
}

/**
 * Kept text keeps every comment and other values keep `/*!` comments. An
 * unclosed comment would take in whatever is written after the value.
 *
 * @param {CSSToken} token a token of a value
 * @param {boolean} keptText whether a browser compares the value as text
 * @returns {boolean} whether the token is a comment that must stay
 */
function mustStay(token, keptText) {
  return (
    token[0] === TokenType.Comment &&
    !isUnclosedComment(token[1]) &&
    (keptText || cssnanoUtils.isImportantCommentToken(token))
  );
}

/**
 * @param {TokenLists} tokenLists
 * @param {TokenListId} list the id of a value
 * @param {string} prop the property as written
 * @returns {boolean} whether the value holds a comment that must stay
 */
export function holdsStayingComment(tokenLists, list, prop) {
  if (!tokenLists.holdsCommentStart(list)) return false;
  const keptText = isKeptText(tokenLists, list, prop);
  return tokenLists.get(list).some((token) => mustStay(token, keptText));
}

/**
 * A comment ends a hex escape before it, so the value without the comment can
 * read differently: the whitespace after it goes to the escape.
 *
 * @param {TokenLists} tokenLists
 * @param {TokenListId} list the id of a value
 * @returns {boolean} whether a comment of the value directly follows an open hex escape
 */
export function holdsCommentAfterHexEscape(tokenLists, list) {
  if (!tokenLists.holdsCommentStart(list)) return false;
  return tokenLists
    .get(list)
    .some(
      (token, index, tokens) =>
        token[0] === TokenType.Comment &&
        !isUnclosedComment(token[1]) &&
        index > 0 &&
        endsInHexEscape(tokens[index - 1])
    );
}

/**
 * A comment that must stay, or one that ends a hex escape, keeps a value as the
 * author wrote it.
 *
 * @param {TokenLists} tokenLists
 * @param {TokenListId} list the id of a value
 * @param {string} prop the property as written
 * @returns {boolean} whether the value is kept as written
 */
export function isKeptAsWritten(tokenLists, list, prop) {
  return (
    holdsStayingComment(tokenLists, list, prop) ||
    holdsCommentAfterHexEscape(tokenLists, list)
  );
}

/**
 * Whether a rewrite of a value holds the comments of the original that must
 * stay, in the same order.
 *
 * @param {TokenLists} tokenLists
 * @param {TokenListId} original the id of the value before the rewrite
 * @param {TokenListId} rewritten the id of the value after it
 * @param {string} prop the property as written
 * @returns {boolean}
 */
export function keepsStayingComments(tokenLists, original, rewritten, prop) {
  const keptText = isKeptText(tokenLists, original, prop);
  const stays = (/** @type {CSSToken} */ token) => mustStay(token, keptText);
  const before = tokenLists.get(original).filter(stays);
  const after = tokenLists.get(rewritten).filter(stays);
  return (
    before.length === after.length &&
    before.every((token, index) => token[1] === after[index][1])
  );
}
