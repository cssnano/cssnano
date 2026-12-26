import cssnanoUtils from '#utils';
/**
 * The functions and brackets open at a token of a value, and what they and the
 * property allow for a number there.
 */
export declare class FrameStack {
    #private;
    /**
     * @param {boolean} keepZeroPercent
     * @param {boolean} keepZeroLength
     * @param {boolean} integerOnly
     */
    constructor(keepZeroPercent: boolean, keepZeroLength: boolean, integerOnly: boolean);
    get isTopLevel(): boolean;
    get isSkipped(): boolean;
    /** Whether a bare number here must be an <integer>. */
    get integerOnly(): boolean;
    get keepZeroPercent(): boolean;
    get keepZeroLength(): boolean;
    /**
     * @param {ReturnType<typeof cssnanoUtils.tokens>[number]} token
     * @return {boolean}
     */
    advance(token: ReturnType<typeof cssnanoUtils.tokens>[number]): boolean;
}
//# sourceMappingURL=frameStack.d.ts.map