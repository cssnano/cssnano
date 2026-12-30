export declare const NO_AT_RULE = 0;
export declare const CONDITIONAL_GROUP = 1;
export declare const LAYER = 2;
export declare const KEYFRAMES = 3;
export declare const IMPORT = 4;
export declare const DEFINITION = 5;
export declare const STYLE_RULE_GROUP = 6;
export declare const OTHER_AT_RULE = 7;
/** `@when`, `@else`, and the conditional group or unknown block before an `@else`. */
export declare const CONDITIONAL_CHAIN = 8;
/** A definition that never replaces an earlier one, so an empty one does nothing. */
export declare const ADDITIVE_DEFINITION = 9;
/**
 * The category of an at-rule from its folded name. A name the table does not
 * hold is OTHER_AT_RULE, which no transform may drop or move rules across.
 *
 * @param {string} name the name, folded by `asciiLowerCase`
 * @return {number} one of the at-rule categories
 */
export declare function atRuleKindOf(name: string): number;
/**
 * Whether an at-rule only groups style rules, so that it has no effect when
 * empty. A layer is not one: an empty layer may fix the layer order.
 *
 * @param {number} atRuleKind one of the at-rule categories
 * @return {boolean}
 */
export declare function onlyGroupsStyleRules(atRuleKind: number): boolean;
/**
 * Whether an entry is a `@layer` at-rule, with a block or as a statement.
 * `kind` is in the parameter type so that declarations are accepted too.
 *
 * @param {{kind: number, atRuleKind?: number}} entry
 * @return {boolean}
 */
export declare function isLayer(entry: {
    kind: number;
    atRuleKind?: number;
}): boolean;
/**
 * Whether the rule merge may remove a block that it has emptied: a conditional
 * group, or a named layer, whose rules it moved to another block of the layer.
 * It leaves the other groups of style rules to postcss-discard-empty.
 *
 * @param {number} atRuleKind one of the at-rule categories
 * @param {boolean} anonymous whether the at-rule is a layer with no name
 * @return {boolean}
 */
export declare function isDroppable(atRuleKind: number, anonymous: boolean): boolean;
/**
 * Whether a block applies its content in circumstances that no other block
 * shares, even one with the same prelude: an unknown at-rule, which may be a
 * definition, a block of a conditional chain, or an anonymous layer.
 *
 * @param {number} atRuleKind one of the at-rule categories
 * @param {boolean} anonymous whether the at-rule is a layer with no name
 * @return {boolean}
 */
export declare function hasOwnContext(atRuleKind: number, anonymous: boolean): boolean;
/**
 * Whether an at-rule joins a conditional chain when an `@else` follows it: a
 * conditional group, or an unknown block, which may be a preprocessor's
 * conditional.
 *
 * @param {number} atRuleKind one of the at-rule categories
 * @param {boolean} block whether the at-rule has a block
 * @return {boolean}
 */
export declare function mayPrecedeElse(atRuleKind: number, block: boolean): boolean;
export declare const NO_ROLE = 0;
export declare const ROLE_CONDITIONAL = 1;
export declare const ROLE_TRANSPARENT = 2;
export declare const ROLE_BARRIER = 3;
/**
 * The role of an at-rule of a category. A style rule may cross a `@layer`
 * statement, which only declares layer order, but not a `@layer` block, which
 * gives its rules their layer.
 *
 * @param {number} atRuleKind one of the at-rule categories
 * @param {boolean} block whether the at-rule has a block
 * @return {number} one of the roles
 */
export declare function atRuleRoleOf(atRuleKind: number, block: boolean): number;
//# sourceMappingURL=atRuleKinds.d.ts.map