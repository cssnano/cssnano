import { TokenType } from '@csstools/css-tokenizer';
declare const { asciiLowerCase, decoded, skipTrivia, substitutionFunctions }: {
    rawCache: typeof import("../utils/rawCache.js").default;
    sourceValue: typeof import("../utils/sourceText.js").sourceValue;
    isAnonymousLayer: typeof import("../utils/isAnonymousLayer.js").default;
    isCSSNewline: typeof import("../utils/isCSSNewline.js").default;
    isCSSWhitespace: typeof import("../utils/isCSSWhitespace.js").default;
    trimCSSWhitespace: typeof import("../utils/trimCSSWhitespace.js").default;
    isAsciiDigit: typeof import("../utils/isAsciiDigit.js").default;
    isHexColorDigits: typeof import("../utils/isHexColorDigits.js").default;
    isHexDigitCode: typeof import("../utils/isHexDigitCode.js").default;
    isImportantComment: typeof import("../utils/isImportantComment.js").default;
    isImportantCommentToken: typeof import("../utils/isImportantComment.js").isImportantCommentToken;
    isTrivia: typeof import("../utils/value.js").isTrivia;
    skipTrivia: typeof import("../utils/value.js").skipTrivia;
    vendorUnprefixed: typeof import("../utils/vendorUnprefixed.js").default;
    isSubstitutionFunction: typeof import("../utils/substitution.js").isSubstitutionFunction;
    isSubstitutionToken: typeof import("../utils/substitution.js").isSubstitutionToken;
    substitutionFunctions: typeof import("../utils/substitution.js").substitutionFunctions;
    TokenType: typeof TokenType;
    applyEdits: typeof import("../utils/value.js").applyEdits;
    asciiLowerCase: typeof import("../utils/asciiLowerCase.js").default;
    balancedStructure: typeof import("../utils/value.js").balancedStructure;
    balancedTokens: typeof import("../utils/value.js").balancedTokens;
    calcSumFunctions: Set<string>;
    closeForOpening: typeof import("../utils/value.js").closeForOpening;
    decoded: typeof import("../utils/value.js").decoded;
    endsWithEscapingBackslash: typeof import("../utils/value.js").endsWithEscapingBackslash;
    lengthUnits: Set<string>;
    mathFunctions: ReadonlyMap<string, readonly [number, number]>;
    numeric: typeof import("../utils/value.js").numeric;
    tokenEnd: typeof import("../utils/value.js").tokenEnd;
    tokenStart: typeof import("../utils/value.js").tokenStart;
    tokens: typeof import("../utils/value.js").tokens;
};
import type { CSSToken } from '@csstools/css-tokenizer';
declare const trustedSupportFunctions: Set<string>;
/**
 * Whether a component is an unresolved value this plugin cannot compute.
 *
 * Only the leading function determines this: var(--x, rgba(0,0,0,.5)) will
 * substitute a user-agent-computed value, so we cannot infer its type from the
 * fallback. Accepting all bracketed tokens instead would allow any function to
 * represent any type—padding-top: url(x) becomes a length, border-top-width:
 * rgb(0 0 0) a width—and user agents ignore both invalid declarations, so
 * merging them produces invalid shorthands.
 *
 * @param {readonly CSSToken[] | undefined} tokens the tokens of the component
 * @param {number} start
 * @param {number} end
 * @return {boolean}
 */
declare function isUnresolved(tokens: readonly CSSToken[] | undefined, start: number, end: number): boolean;
/**
 * @param {string} name - a function name as written, possibly vendor-prefixed
 * @return {boolean} whether the function is one this plugin trusts
 */
declare function isTrustedFunction(name: string): boolean;
/**
 * Whether a component is a substitution function specifically — the one class
 * of trusted function whose type stays unknowable after substitution, so it
 * can fill any border component rather than only the ones its own type
 * matches.
 *
 * @param {readonly CSSToken[] | undefined} tokens the tokens of the component
 * @param {number} start
 * @param {number} end
 * @return {boolean}
 */
declare function isSubstitution(tokens: readonly CSSToken[] | undefined, start: number, end: number): boolean;
export { isSubstitution, isTrustedFunction, isUnresolved, substitutionFunctions, trustedSupportFunctions, };
//# sourceMappingURL=unresolved.d.ts.map