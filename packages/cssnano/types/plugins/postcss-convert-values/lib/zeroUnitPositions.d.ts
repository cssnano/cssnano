export type ZeroUnitPositions = {
    /**
     * the kind of zero this is about
     */
    unit: 'percentage' | 'length';
    /**
     * the first argument or value that can lose it
     */
    from: number;
    /**
     * the one after the last
     */
    to: number;
    /**
     * a keyword of the first argument after which it
     * can lose it too
     */
    startsAt?: string;
    /**
     * a keyword of the first argument after which it
     * cannot
     */
    stopsAt?: string;
};
/**
 * By function name, lowercased and without a vendor prefix.
 *
 * @type {ReadonlyMap<string, ZeroUnitPositions>}
 */
export declare const argumentPositions: ReadonlyMap<string, ZeroUnitPositions>;
/**
 * By property name, lowercased and without a vendor prefix.
 *
 * @type {ReadonlyMap<string, ZeroUnitPositions>}
 */
export declare const valuePositions: ReadonlyMap<string, ZeroUnitPositions>;
//# sourceMappingURL=zeroUnitPositions.d.ts.map