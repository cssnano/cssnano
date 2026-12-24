declare const { TokenType, tokens }: {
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
import type { ValueBuffer } from '../../../values/valueBuffer.js';
export type CSSToken = ReturnType<typeof tokens>[number];
/**
 * A custom property with a `U+` range may be read as `unicode-range` or as
 * anything else, and `u+1.0e2` is a range then a number in one, a single
 * number in the other, so no edit is safe for both. Before an edit the source
 * text is checked; after one, the tokens are, so the text is serialized only
 * when they may hold a range.
 *
 * @param {ValueBuffer} buffer
 * @return {boolean}
 */
export declare function containsUnicodeRange(buffer: ValueBuffer): boolean;
export {};
//# sourceMappingURL=unicodeRange.d.ts.map