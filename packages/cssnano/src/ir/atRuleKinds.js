import vendorUnprefixed from '../utils/vendorUnprefixed.js';

/*
 * The category of an at-rule, held by the two at-rule kinds and by the
 * neutral value of the others.
 */
export const NO_AT_RULE = 0;
export const CONDITIONAL_GROUP = 1;
export const LAYER = 2;
export const KEYFRAMES = 3;
export const IMPORT = 4;
export const DEFINITION = 5;
export const STYLE_RULE_GROUP = 6;
export const OTHER_AT_RULE = 7;
/** `@when`, `@else`, and the conditional group or unknown block before an `@else`. */
export const CONDITIONAL_CHAIN = 8;
/** A definition that never replaces an earlier one, so an empty one does nothing. */
export const ADDITIVE_DEFINITION = 9;

/**
 * What each at-rule is, by its folded name: the one place that says so. A
 * conditional group's content cascades as the top level does; that of another
 * style rule group cascades in its own way. A definition holds no style rule:
 * it applies the same way to a style rule on either side of it, and may count
 * even when empty, unless it is additive.
 *
 * @type {ReadonlyMap<string, number>}
 */
const AT_RULE_KINDS = new Map([
  ['media', CONDITIONAL_GROUP],
  ['supports', CONDITIONAL_GROUP],
  ['container', CONDITIONAL_GROUP],
  ['scope', STYLE_RULE_GROUP],
  ['starting-style', STYLE_RULE_GROUP],
  ['when', CONDITIONAL_CHAIN],
  ['else', CONDITIONAL_CHAIN],
  ['layer', LAYER],
  ['import', IMPORT],
  ['keyframes', KEYFRAMES],
  ['color-profile', DEFINITION],
  ['counter-style', DEFINITION],
  ['font-face', ADDITIVE_DEFINITION],
  ['font-feature-values', DEFINITION],
  ['font-palette-values', DEFINITION],
  ['page', ADDITIVE_DEFINITION],
  ['position-try', DEFINITION],
  ['property', DEFINITION],
  ['view-transition', DEFINITION],
]);

/**
 * The category of an at-rule from its folded name. A name the table does not
 * hold is OTHER_AT_RULE, which no transform may drop or move rules across.
 *
 * @param {string} name the name, folded by `asciiLowerCase`
 * @return {number} one of the at-rule categories
 */
export function atRuleKindOf(name) {
  const kind = AT_RULE_KINDS.get(name);
  if (kind !== undefined) return kind;
  const unprefixed = vendorUnprefixed(name);
  if (unprefixed === 'keyframes') return KEYFRAMES;
  // The legacy `@-ms-viewport`, no longer in any spec.
  if (unprefixed === 'viewport') return DEFINITION;
  return OTHER_AT_RULE;
}

/**
 * Whether an at-rule only groups style rules, so that it has no effect when
 * empty. A layer is not one: an empty layer may fix the layer order.
 *
 * @param {number} atRuleKind one of the at-rule categories
 * @return {boolean}
 */
export function onlyGroupsStyleRules(atRuleKind) {
  return atRuleKind === CONDITIONAL_GROUP || atRuleKind === STYLE_RULE_GROUP;
}

/**
 * Whether an entry is a `@layer` at-rule, with a block or as a statement.
 * `kind` is in the parameter type so that declarations are accepted too.
 *
 * @param {{kind: number, atRuleKind?: number}} entry
 * @return {boolean}
 */
export function isLayer(entry) {
  return entry.atRuleKind === LAYER;
}

/**
 * Whether the rule merge may remove a block that it has emptied: a conditional
 * group, or a named layer, whose rules it moved to another block of the layer.
 * It leaves the other groups of style rules to postcss-discard-empty.
 *
 * @param {number} atRuleKind one of the at-rule categories
 * @param {boolean} anonymous whether the at-rule is a layer with no name
 * @return {boolean}
 */
export function isDroppable(atRuleKind, anonymous) {
  return (
    atRuleKind === CONDITIONAL_GROUP || (atRuleKind === LAYER && !anonymous)
  );
}

/**
 * Whether a block applies its content in circumstances that no other block
 * shares, even one with the same prelude: an unknown at-rule, which may be a
 * definition, a block of a conditional chain, or an anonymous layer.
 *
 * @param {number} atRuleKind one of the at-rule categories
 * @param {boolean} anonymous whether the at-rule is a layer with no name
 * @return {boolean}
 */
export function hasOwnContext(atRuleKind, anonymous) {
  return (
    atRuleKind === OTHER_AT_RULE ||
    atRuleKind === CONDITIONAL_CHAIN ||
    (atRuleKind === LAYER && anonymous)
  );
}

/**
 * Whether an at-rule joins a conditional chain when an `@else` follows it: a
 * conditional group, or an unknown block, which may be a preprocessor's
 * conditional.
 *
 * @param {number} atRuleKind one of the at-rule categories
 * @param {boolean} block whether the at-rule has a block
 * @return {boolean}
 */
export function mayPrecedeElse(atRuleKind, block) {
  return (
    atRuleKind === CONDITIONAL_GROUP || (atRuleKind === OTHER_AT_RULE && block)
  );
}

/*
 * Whether an at-rule's place matters to the cascade of the style rules around
 * it: a conditional group's content cascades as the top level does, a
 * transparent at-rule changes neither the cascade nor name resolution, and a
 * barrier may depend on its position.
 */
export const NO_ROLE = 0;
export const ROLE_CONDITIONAL = 1;
export const ROLE_TRANSPARENT = 2;
export const ROLE_BARRIER = 3;

/**
 * The role of an at-rule of a category. A style rule may cross a `@layer`
 * statement, which only declares layer order, but not a `@layer` block, which
 * gives its rules their layer.
 *
 * @param {number} atRuleKind one of the at-rule categories
 * @param {boolean} block whether the at-rule has a block
 * @return {number} one of the roles
 */
export function atRuleRoleOf(atRuleKind, block) {
  if (atRuleKind === CONDITIONAL_GROUP) return ROLE_CONDITIONAL;
  const transparent = block
    ? atRuleKind === KEYFRAMES ||
      atRuleKind === DEFINITION ||
      atRuleKind === ADDITIVE_DEFINITION
    : atRuleKind === LAYER;
  return transparent ? ROLE_TRANSPARENT : ROLE_BARRIER;
}
