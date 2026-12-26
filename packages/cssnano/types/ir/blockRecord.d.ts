import type { TokenListId } from './tokenLists.js';
/** @import {DeclarationRecord} from './declarationRecord.js' */
/** @import {TokenListId} from './tokenLists.js' */
export declare const STYLESHEET = 0;
export declare const RULE = 1;
export declare const DECLARATION = 2;
export declare const COMMENT = 3;
export declare const AT_RULE_BLOCK = 4;
export declare const AT_RULE_STATEMENT = 5;
export declare const NO_AT_RULE = 0;
export declare const CONDITIONAL_GROUP = 1;
export declare const LAYER = 2;
export declare const KEYFRAMES = 3;
export declare const IMPORT = 4;
export declare const OTHER_AT_RULE = 5;
export type ArenaIndex = number & {
    readonly brand: unique symbol;
};
export type ChainPosition = number & {
    readonly brand: unique symbol;
};
/**
 * The place of an entry in the arena of a run's records. It stays the same
 * while the entry moves between chains, unlike its chain position.
 *
 * @typedef {number & {readonly brand: unique symbol}} ArenaIndex
 */
/**
 * The place of an entry in the ordered children read from a chain, counted
 * from 0. It changes whenever an entry before it is linked or unlinked.
 *
 * @typedef {number & {readonly brand: unique symbol}} ChainPosition
 */
/** The id of an entry that has no prelude. */
export declare const NO_PRELUDE = -1;
/**
 * The category of an at-rule from its folded name. Conditional groups hold
 * rules whose declarations cascade as they do at the top level. A keyframes may
 * carry a vendor prefix.
 *
 * @param {string} name the name, folded by `asciiLowerCase`
 * @return {number} one of the at-rule categories
 */
export declare function atRuleKindOf(name: string): number;
export declare const NO_ROLE = 0;
export declare const ROLE_CONDITIONAL = 1;
export declare const ROLE_TRANSPARENT = 2;
export declare const ROLE_BARRIER = 3;
export declare const TRANSPARENT_BLOCK_NAMES: Set<string>;
/**
 * The role of an at-rule from its folded name. A style rule may cross a
 * `@layer` statement, which only declares layer order, but not a `@layer`
 * block, which gives its rules their layer.
 *
 * @param {string} name the name, folded by `asciiLowerCase`
 * @param {boolean} block whether the at-rule has a block
 * @param {number} [kind] the category of `name`, when the caller has it
 * @param {string} [unprefixed] `name` without its vendor prefix, when the
 * caller has it
 * @return {number} one of the roles
 */
export declare function atRuleRoleOfName(name: string, block: boolean, kind?: number, unprefixed?: string): number;
/**
 * @param {number} kind
 * @return {boolean} whether an entry of the kind is a rule, an at-rule or the stylesheet, not a declaration or a comment
 */
export declare function isRuleOrAtRuleKind(kind: number): boolean;
/**
 * The record of a container that the merge visits: the stylesheet, an at-rule
 * with a block, or a rule that holds rules or at-rules. Its children are the
 * entries its chain links, which `BlockRecords` keeps. Every record class holds
 * the same facts, with neutral values where they do not apply.
 */
export declare class BlockRecord {
    /** @type {typeof STYLESHEET | typeof AT_RULE_BLOCK} what the block is */
    kind: typeof STYLESHEET | typeof AT_RULE_BLOCK;
    /** @type {ArenaIndex} the place of the block in the arena of its records, -1 until added */
    index: ArenaIndex;
    /**
     * The whitespace before the block, as its node's `raws.before` gives it at
     * the build, or null when the node has none and the printer infers it;
     * write-back assigns the value a merge gives the record. The stylesheet has
     * none, so its value is ''.
     *
     * @type {string | null}
     */
    before: string | null;
    /** @type {number} the category of an at-rule, NO_AT_RULE for the stylesheet */
    atRuleKind: number;
    /** @type {string} the folded name of an at-rule, '' for the stylesheet */
    name: string;
    /**
     * The kind within which the order of transparent at-rules matters: the
     * name without its vendor prefix, since browsers that know both spellings,
     * such as `@-webkit-keyframes` and `@keyframes`, read them as one kind. ''
     * for the stylesheet.
     *
     * @type {string}
     */
    orderKey: string;
    /** @type {number} the role of an at-rule, NO_ROLE for the stylesheet */
    role: number;
    /** @type {boolean} whether the block is a layer with no name, or only comments as its prelude */
    anonymous: boolean;
    /** @type {number} the interned id of the at-rule's prelude, or NO_PRELUDE */
    preludeId: number;
    /**
     * The arena index of the record whose raws a merged entry prints, or -1 for
     * an entry that keeps its own raws. Every record shape holds it.
     *
     * @type {number}
     */
    template: number;
    /** @type {boolean} whether the block applies nothing once it is empty */
    droppable: boolean;
    /**
     * The whitespace between the at-rule's prelude and its block, or null when
     * the node has none. The stylesheet has none.
     *
     * @type {string | null}
     */
    between: string | null;
    /**
     * The whitespace after the last child of the block, or null, see `between`.
     * For the stylesheet it is the root's `after`.
     *
     * @type {string | null}
     */
    after: string | null;
    /**
     * Whether the block's last declaration is followed by a semicolon, or null
     * when PostCSS left it undefined, so the printer infers it.
     *
     * @type {boolean | null}
     */
    semicolon: boolean | null;
    /**
     * The whitespace between the at-rule's name and its prelude, or null.
     *
     * @type {string | null}
     */
    afterName: string | null;
    /**
     * The list of the text as written, when the identity fields do not spell it;
     * -1 when they do. Set at the build, and reset by every edit of the identity.
     *
     * @type {TokenListId | -1}
     */
    writtenList: TokenListId | -1;
    /**
     * Whether an edit wrote the prelude, so write-back assigns its text to the
     * node. The list of the prelude is `preludeId`.
     *
     * @type {boolean}
     */
    marked: boolean;
    /**
     * The id of the circumstances under which the block applies its content, as
     * `containerContext` gives it. A block moves only between equal containers,
     * so the id holds for the whole run. The record walk refreshes it after the
     * block's prelude or its enclosing context is folded.
     *
     * @type {number}
     */
    context: number;
    /**
     * Whether a declaration of the block holds `revert-rule`, which rolls its
     * property back to what the rules before it set. Its declarations then stay
     * together and apart from those of every other block. Set at the build.
     *
     * @type {boolean}
     */
    revertsRule: boolean;
    /**
     * @param {typeof STYLESHEET | typeof AT_RULE_BLOCK} kind
     * @param {string | null} before
     * @param {number} atRuleKind the category of the at-rule, NO_AT_RULE for the stylesheet
     * @param {string} name the folded name, or ''
     * @param {boolean} anonymous
     * @param {number} preludeId
     */
    constructor(kind: typeof STYLESHEET | typeof AT_RULE_BLOCK, before: string | null, atRuleKind: number, name: string, anonymous: boolean, preludeId: number);
}
/**
 * A child of a block that is neither a rule, an at-rule with a block, nor a
 * declaration: a comment or a statement at-rule. It takes an index in the arena
 * so that a block's children hold indices alone.
 */
export declare class NodeEntry {
    /** @type {typeof COMMENT | typeof AT_RULE_STATEMENT} what the entry is */
    kind: typeof COMMENT | typeof AT_RULE_STATEMENT;
    /** @type {ArenaIndex} the place of the entry in the arena, -1 until added */
    index: ArenaIndex;
    /** @type {string | null} the whitespace before the node, see `BlockRecord#before` */
    before: string | null;
    /** @type {number} the category of the at-rule, NO_AT_RULE for a comment */
    atRuleKind: number;
    /** @type {string} the folded name of an at-rule, '' for a comment */
    name: string;
    /** @type {string} the kind its order is kept within, see `BlockRecord#orderKey`; '' for a comment */
    orderKey: string;
    /** @type {number} the role of an at-rule, NO_ROLE for a comment */
    role: number;
    /** @type {boolean} whether a layer statement is anonymous */
    anonymous: boolean;
    /** @type {number} the interned id of the at-rule's prelude, or NO_PRELUDE */
    preludeId: number;
    /**
     * The arena index of the record whose raws a merged entry prints, or -1 for
     * an entry that keeps its own raws. Every record shape holds it.
     *
     * @type {number}
     */
    template: number;
    /** @type {string} the text of a comment, '' for an at-rule */
    text: string;
    /** @type {boolean} whether a comment is important, which the merge keeps */
    important: boolean;
    /**
     * The whitespace between an at-rule's prelude and its semicolon, or null.
     * A comment has none.
     *
     * @type {string | null}
     */
    between: string | null;
    /**
     * The whitespace between an at-rule's name and its prelude, or null.
     *
     * @type {string | null}
     */
    afterName: string | null;
    /**
     * The list of the text as written, when the identity fields do not spell it;
     * -1 when they do. Set at the build, and reset by every edit of the identity.
     *
     * @type {TokenListId | -1}
     */
    writtenList: TokenListId | -1;
    /**
     * Whether an edit wrote the prelude, so write-back assigns its text to the
     * node. The list of the prelude is `preludeId`.
     *
     * @type {boolean}
     */
    marked: boolean;
    /**
     * @param {typeof COMMENT | typeof AT_RULE_STATEMENT} kind
     * @param {string | null} before
     * @param {number} atRuleKind the category of the at-rule, NO_AT_RULE for a comment
     * @param {string} name
     * @param {boolean} anonymous
     * @param {number} preludeId
     * @param {string} [text] the text of a comment
     * @param {boolean} [important] whether a comment is important
     */
    constructor(kind: typeof COMMENT | typeof AT_RULE_STATEMENT, before: string | null, atRuleKind: number, name: string, anonymous: boolean, preludeId: number, text?: string, important?: boolean);
}
//# sourceMappingURL=blockRecord.d.ts.map