import cssnanoUtils from '#utils';
export type CSSToken = ReturnType<typeof cssnanoUtils.tokens>[number];
import type { ZeroUnitPositions } from './zeroUnitPositions.js';
export type Frame = {
    /**
     * the token type that closes it
     */
    close: string;
    keepZeroPercent: boolean;
    keepZeroLength: boolean;
    /**
     * quirks-mode handling: whether a bare
     * number stays
     */
    keepQuirksNumbers: boolean;
    /**
     * whether a bare number must be an <integer>
     */
    integerOnly: boolean;
    positions: ZeroUnitPositions | undefined;
    /**
     * the current argument, or the current value of a
     * property
     */
    position: number;
    /**
     * whether a substitution came before, which may
     * stand for several arguments or values
     */
    substituted: boolean;
};
export type PropertyRules = {
    keepZeroPercent: boolean;
    keepZeroLength: boolean;
    keepQuirksNumbers: boolean;
    integerOnly: boolean;
    valuePositions: ZeroUnitPositions | undefined;
};
/**
 * The functions and brackets open at a token of a value, and what they and the
 * property allow for a number there.
 */
export declare class FrameStack {
    #private;
    /** @param {PropertyRules} property what it allows at the top level */
    constructor(property: PropertyRules);
    get isTopLevel(): boolean;
    get isSkipped(): boolean;
    /** Whether a bare number here must be an <integer>. */
    get integerOnly(): boolean;
    /** Whether a bare number here stays as written because of quirks mode. */
    get keepQuirksNumbers(): boolean;
    get keepZeroPercent(): boolean;
    get keepZeroLength(): boolean;
    /**
     * @param {CSSToken} token
     * @return {boolean}
     */
    advance(token: CSSToken): boolean;
}
//# sourceMappingURL=frameStack.d.ts.map