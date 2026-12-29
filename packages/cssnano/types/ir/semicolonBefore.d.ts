/**
 * Whether a stray semicolon stands before an at-rule. Browsers may drop such an
 * at-rule, so it is never equal to one without the semicolon.
 *
 * @param {{before: string | null}} atRule
 * @return {boolean}
 */
export declare function followsSemicolon({ before }: {
    before: string | null;
}): boolean;
/**
 * The separator of an entry that takes the whitespace of another. A stray
 * semicolon belongs to the entry after it, so it neither passes on nor is lost.
 *
 * @param {string | null} own the separator the entry has
 * @param {string | null} other the separator whose whitespace it takes
 * @return {string | null}
 */
export declare function withWhitespaceOf(own: string | null, other: string | null): string | null;
//# sourceMappingURL=semicolonBefore.d.ts.map