export declare const longstandingUnits: Set<string>;
export declare const longstandingFunctions: Set<string>;
/**
 * The longstanding syntax that a browser below the floor may lack. Every
 * target at or above the floor parses it, so the plugin grants it then.
 *
 * @type {ReadonlySet<string>}
 */
export declare const longstandingFeatures: ReadonlySet<string>;
/**
 * Every feature but a ubiquitous function such as `rgba()`,
 * which stylesheets use without fallbacks.
 *
 * @param {string} feature
 * @return {boolean} whether a merged shorthand would be rejected by a browser
 * that lacks the feature, taking the other sides with it
 */
export declare function blocksMerge(feature: string): boolean;
export type Enclosing = 'math' | 'color' | 'other';
/**
 * @param {import('../merge/longhand/blockDeclarations.js').DeclarationItem} decl
 * @return {Set<string>} the features a browser must support to parse the
 * declaration's value
 */
export declare function supportDependenciesOf(decl: import('../merge/longhand/blockDeclarations.js').DeclarationItem): Set<string>;
//# sourceMappingURL=syntaxFeatures.d.ts.map