export type Dimension = 'time' | 'angle' | 'length' | 'number' | `dimension:${string}` | null;
export type TimeClassification = {
    isMath: boolean;
    dimension: Dimension;
    isNonNegative: boolean;
};
/** @param {import('./tokenize.js').Term} node @return {TimeClassification} */
export default function classifyTime(node: import('./tokenize.js').Term): TimeClassification;
//# sourceMappingURL=isTime.d.ts.map