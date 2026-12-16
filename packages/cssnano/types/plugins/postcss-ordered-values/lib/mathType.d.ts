export declare const timeUnits: Set<string>;
export declare const angleUnits: Set<string>;
export type Frame = {
    name: string | null;
    values: string[];
    operators: string[];
    args: string[];
    expectOperand: boolean;
};
export type ParserState = {
    input: import('@csstools/css-tokenizer').CSSToken[];
    frames: Frame[];
    stack: import('@csstools/css-tokenizer').TokenType[];
};
/** @param {import('@csstools/css-tokenizer').CSSToken[]} input @return {string | null} */
export declare function parseMath(input: import('@csstools/css-tokenizer').CSSToken[]): string | null;
//# sourceMappingURL=mathType.d.ts.map