declare const { TokenType }: {
    rawCache: typeof import("../../../utils/rawCache.js").default;
    sourceValue: typeof import("../../../utils/sourceText.js").sourceValue;
    isAnonymousLayer: typeof import("../../../utils/isAnonymousLayer.js").default;
    isCSSNewline: typeof import("../../../utils/isCSSNewline.js").default;
    isCSSWhitespace: typeof import("../../../utils/isCSSWhitespace.js").default;
    trimCSSWhitespace: typeof import("../../../utils/trimCSSWhitespace.js").default;
    isAsciiDigit: typeof import("../../../utils/isAsciiDigit.js").default;
    isHexColorDigits: typeof import("../../../utils/isHexColorDigits.js").default;
    isHexDigitCode: typeof import("../../../utils/isHexDigitCode.js").default;
    isImportantComment: typeof import("../../../utils/isImportantComment.js").default;
    isImportantCommentToken: typeof import("../../../utils/isImportantComment.js").isImportantCommentToken;
    isTrivia: typeof import("../../../utils/value.js").isTrivia;
    skipTrivia: typeof import("../../../utils/value.js").skipTrivia;
    vendorUnprefixed: typeof import("../../../utils/vendorUnprefixed.js").default;
    isSubstitutionFunction: typeof import("../../../utils/substitution.js").isSubstitutionFunction;
    isSubstitutionToken: typeof import("../../../utils/substitution.js").isSubstitutionToken;
    substitutionFunctions: typeof import("../../../utils/substitution.js").substitutionFunctions;
    TokenType: typeof import("@csstools/css-tokenizer").TokenType;
    applyEdits: typeof import("../../../utils/value.js").applyEdits;
    asciiLowerCase: typeof import("../../../utils/asciiLowerCase.js").default;
    balancedStructure: typeof import("../../../utils/value.js").balancedStructure;
    balancedTokens: typeof import("../../../utils/value.js").balancedTokens;
    calcSumFunctions: Set<string>;
    closeForOpening: typeof import("../../../utils/value.js").closeForOpening;
    decoded: typeof import("../../../utils/value.js").decoded;
    endsWithEscapingBackslash: typeof import("../../../utils/value.js").endsWithEscapingBackslash;
    lengthUnits: Set<string>;
    mathFunctions: ReadonlyMap<string, readonly [number, number]>;
    numeric: typeof import("../../../utils/value.js").numeric;
    tokenEnd: typeof import("../../../utils/value.js").tokenEnd;
    tokenStart: typeof import("../../../utils/value.js").tokenStart;
    tokens: typeof import("../../../utils/value.js").tokens;
};
export type CSSToken = import('@csstools/css-tokenizer').CSSToken;
import type { TokenEdit } from '../../../values/valueBuffer.js';
/** @typedef {import('@csstools/css-tokenizer').CSSToken} CSSToken */
/** @import {TokenEdit} from '../../../values/valueBuffer.js' */
/** @type {(value: string) => CSSToken[]} */
declare const sharedTokens: (value: string) => CSSToken[];
export type TokenPosition = 'bare' | 'bracketed' | 'argument' | 'nested' | 'other';
export type Frame = {
    arguments?: number[];
    index: number;
    close: string;
    name?: string;
    substitution?: boolean;
};
export type Walk = {
    frames: Frame[];
    substitutions: number;
};
/**
 * The identifier token that spells an encoded name as the encoder wrote it,
 * so the token keeps that text even when the encoder's output is not an
 * identifier the tokenizer would read back.
 *
 * @param {string} name
 * @return {CSSToken}
 */
declare function encodedIdent(name: string): CSSToken;
/**
 * Return the token that names an at-rule, such as the identifier or the string
 * of `@keyframes`, ignoring the whitespace and comments around it.
 *
 * @param {readonly CSSToken[]} parsedTokens the tokens of the prelude
 * @return {import('@csstools/css-tokenizer').TokenIdent | import('@csstools/css-tokenizer').TokenString | undefined}
 */
declare function atRuleNameToken(parsedTokens: readonly CSSToken[]): import('@csstools/css-tokenizer').TokenIdent | import('@csstools/css-tokenizer').TokenString | undefined;
/**
 * Walk a value's tokens in source order and let the callback replace
 * spellings; each token's position tells where it sits.
 *
 * @param {string} value
 * @param {(token: CSSToken, position: TokenPosition) => string|undefined} callback
 * @param {Map<string, number[]>} [functions]
 * @param {readonly CSSToken[]} [parsedTokens]
 * @return {string}
 */
declare function rewrite(value: string, callback: (token: CSSToken, position: TokenPosition) => string | undefined, functions?: Map<string, number[]>, parsedTokens?: readonly CSSToken[]): string;
/**
 * Collect the edits that swap tokens for the tokens a callback returns. The
 * walk and the positions are the same as rewrite's.
 *
 * @param {readonly CSSToken[]} parsedTokens
 * @param {(token: CSSToken, position: TokenPosition) => CSSToken | undefined} callback
 * @param {Map<string, number[]>} [functions]
 * @return {TokenEdit[]}
 */
declare function tokenEdits(parsedTokens: readonly CSSToken[], callback: (token: CSSToken, position: TokenPosition) => CSSToken | undefined, functions?: Map<string, number[]>): TokenEdit[];
/**
 * Collect into a set the identifiers a value names from positions no grammar
 * defines. Leave those names unrenamed.
 *
 * @param {string} value
 * @param {Set<string>} into
 * @param {readonly CSSToken[]} [parsedTokens]
 */
declare function collectOpaqueIdents(value: string, into: Set<string>, parsedTokens?: readonly CSSToken[]): void;
export { TokenType, atRuleNameToken, collectOpaqueIdents, encodedIdent, rewrite, sharedTokens as tokens, tokenEdits, };
//# sourceMappingURL=value.d.ts.map