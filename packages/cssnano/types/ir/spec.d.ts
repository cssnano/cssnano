declare const initialValues: Map<string, string>;
/**
 * The slots a merge fills, in grammar order. For what a shorthand overwrites,
 * use `longhandsOf` in `propertyTable.js`.
 *
 * @param {string} name
 * @return {string[]}
 */
declare function shorthand(name: string): string[];
export declare const sides: string[];
/**
 * The groups of box properties: a physical shorthand and two axis shorthands
 * that set a flow-relative start and end.
 *
 * @type {Map<string, {
 *   axisShorthands: string[],
 *   grammar: {auto: boolean, percentage: boolean, negative: boolean}
 * }>}
 */
export declare const boxGroups: Map<string, {
    axisShorthands: string[];
    grammar: {
        auto: boolean;
        percentage: boolean;
        negative: boolean;
    };
}>;
export declare const cssWideKeywords: Set<string>;
export declare const lineStyles: Set<string>;
export declare const lineWidthKeywords: Set<string>;
export declare const namedColors: Set<string>;
export declare const colorFunctions: Set<string>;
export { shorthand };
export { initialValues };
declare const _default: {
    sides: string[];
    boxGroups: Map<string, {
        axisShorthands: string[];
        grammar: {
            auto: boolean;
            percentage: boolean;
            negative: boolean;
        };
    }>;
    borderComponents: string[];
    shorthand: typeof shorthand;
    initialValues: Map<string, string>;
    borderProperties: Set<string>;
    flowRelativeBorderProperties: Set<string>;
    cssWideKeywords: Set<string>;
    lineStyles: Set<string>;
    lineWidthKeywords: Set<string>;
    namedColors: Set<string>;
    colorFunctions: Set<string>;
};
export default _default;
//# sourceMappingURL=spec.d.ts.map