/**
 * Parses `<layer-name>#` per CSS Cascade 5. Browsers ignore a statement
 * with any invalid name, so those return `undefined` and declare nothing,
 * as does an empty prelude, which names no layer.
 *
 * @param {readonly import('@csstools/css-tokenizer').CSSToken[]} prelude the
 *   tokens of the prelude
 * @return {string[][] | undefined} the segments of each name
 */
export declare function parseLayerNames(prelude: readonly import('@csstools/css-tokenizer').CSSToken[]): string[][] | undefined;
//# sourceMappingURL=layerNames.d.ts.map