import vendorUnprefixed from '../utils/vendorUnprefixed.js';

/** @import {DeclarationRecord} from './declarationRecord.js' */
/** @import {TokenListId} from './tokenLists.js' */

/*
 * What an entry is, as a small integer. The window between build and
 * write-back reads these instead of the node's type, name and params.
 */
export const STYLESHEET = 0;
export const RULE = 1;
export const DECLARATION = 2;
export const COMMENT = 3;
export const AT_RULE_BLOCK = 4;
export const AT_RULE_STATEMENT = 5;

/*
 * The category of an at-rule, held by the two at-rule kinds and by the
 * neutral value of the others.
 */
export const NO_AT_RULE = 0;
export const CONDITIONAL_GROUP = 1;
export const LAYER = 2;
export const KEYFRAMES = 3;
export const IMPORT = 4;
export const OTHER_AT_RULE = 5;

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
export const NO_PRELUDE = -1;

const CONDITIONAL_GROUP_NAMES = new Set(['media', 'supports', 'container']);

/**
 * The category of an at-rule from its folded name. Conditional groups hold
 * rules whose declarations cascade as they do at the top level. A keyframes may
 * carry a vendor prefix.
 *
 * @param {string} name the name, folded by `asciiLowerCase`
 * @return {number} one of the at-rule categories
 */
export function atRuleKindOf(name) {
  if (CONDITIONAL_GROUP_NAMES.has(name)) return CONDITIONAL_GROUP;
  if (name === 'layer') return LAYER;
  if (vendorUnprefixed(name) === 'keyframes') return KEYFRAMES;
  if (name === 'import') return IMPORT;
  return OTHER_AT_RULE;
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

// Blocks that hold no style rule: what they define applies the same way to a
// style rule on either side of them, though their order among themselves
// matters.
export const TRANSPARENT_BLOCK_NAMES = new Set([
  'color-profile',
  'counter-style',
  'font-face',
  'font-feature-values',
  'font-palette-values',
  'page',
  'position-try',
  'property',
  'view-transition',
]);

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
export function atRuleRoleOfName(
  name,
  block,
  kind = atRuleKindOf(name),
  unprefixed = vendorUnprefixed(name)
) {
  if (kind === CONDITIONAL_GROUP) return ROLE_CONDITIONAL;
  if (block) {
    // The legacy `@-ms-viewport`, no longer in any spec.
    if (unprefixed === 'viewport') return ROLE_TRANSPARENT;
    return kind === KEYFRAMES || TRANSPARENT_BLOCK_NAMES.has(name)
      ? ROLE_TRANSPARENT
      : ROLE_BARRIER;
  }
  return kind === LAYER ? ROLE_TRANSPARENT : ROLE_BARRIER;
}

/**
 * @param {number} kind
 * @return {boolean} whether an entry of the kind is a rule, an at-rule or the stylesheet, not a declaration or a comment
 */
export function isRuleOrAtRuleKind(kind) {
  return kind !== DECLARATION && kind !== COMMENT;
}

/**
 * The record of a container that the merge visits: the stylesheet, an at-rule
 * with a block, or a rule that holds rules or at-rules. Its children are the
 * entries its chain links, which `BlockRecords` keeps. Every record class holds
 * the same facts, with neutral values where they do not apply.
 */
export class BlockRecord {
  /** @type {typeof STYLESHEET | typeof AT_RULE_BLOCK} what the block is */
  kind;

  /** @type {ArenaIndex} the place of the block in the arena of its records, -1 until added */
  index = /** @type {ArenaIndex} */ (-1);

  /**
   * The whitespace before the block, as its node's `raws.before` gives it at
   * the build, or null when the node has none and the printer infers it;
   * write-back assigns the value a merge gives the record. The stylesheet has
   * none, so its value is ''.
   *
   * @type {string | null}
   */
  before;

  /** @type {number} the category of an at-rule, NO_AT_RULE for the stylesheet */
  atRuleKind;

  /** @type {string} the folded name of an at-rule, '' for the stylesheet */
  name;

  /**
   * The kind within which the order of transparent at-rules matters: the
   * name without its vendor prefix, since browsers that know both spellings,
   * such as `@-webkit-keyframes` and `@keyframes`, read them as one kind. ''
   * for the stylesheet.
   *
   * @type {string}
   */
  orderKey;

  /** @type {number} the role of an at-rule, NO_ROLE for the stylesheet */
  role;

  /** @type {boolean} whether the block is a layer with no name, or only comments as its prelude */
  anonymous;

  /** @type {number} the interned id of the at-rule's prelude, or NO_PRELUDE */
  preludeId;

  /**
   * The arena index of the record whose raws a merged entry prints, or -1 for
   * an entry that keeps its own raws. Every record shape holds it.
   *
   * @type {number}
   */
  template = -1;

  /** @type {boolean} whether the block applies nothing once it is empty */
  droppable;

  /**
   * The whitespace between the at-rule's prelude and its block, or null when
   * the node has none. The stylesheet has none.
   *
   * @type {string | null}
   */
  between = null;

  /**
   * The whitespace after the last child of the block, or null, see `between`.
   * For the stylesheet it is the root's `after`.
   *
   * @type {string | null}
   */
  after = null;

  /**
   * Whether the block's last declaration is followed by a semicolon, or null
   * when PostCSS left it undefined, so the printer infers it.
   *
   * @type {boolean | null}
   */
  semicolon = null;

  /**
   * The whitespace between the at-rule's name and its prelude, or null.
   *
   * @type {string | null}
   */
  afterName = null;

  /**
   * The list of the text as written, when the identity fields do not spell it;
   * -1 when they do. Set at the build, and reset by every edit of the identity.
   *
   * @type {TokenListId | -1}
   */
  writtenList = -1;
  /**
   * Whether an edit wrote the prelude, so write-back assigns its text to the
   * node. The list of the prelude is `preludeId`.
   *
   * @type {boolean}
   */
  marked = false;

  /**
   * The id of the circumstances under which the block applies its content, as
   * `containerContext` gives it. A block moves only between equal containers,
   * so the id holds for the whole run. The record walk refreshes it after the
   * block's prelude or its enclosing context is folded.
   *
   * @type {number}
   */
  context = -1;

  /**
   * Whether a declaration of the block holds `revert-rule`, which rolls its
   * property back to what the rules before it set. Its declarations then stay
   * together and apart from those of every other block. Set at the build.
   *
   * @type {boolean}
   */
  revertsRule = false;

  /**
   * @param {typeof STYLESHEET | typeof AT_RULE_BLOCK} kind
   * @param {string | null} before
   * @param {number} atRuleKind the category of the at-rule, NO_AT_RULE for the stylesheet
   * @param {string} name the folded name, or ''
   * @param {boolean} anonymous
   * @param {number} preludeId
   */
  constructor(kind, before, atRuleKind, name, anonymous, preludeId) {
    this.kind = kind;
    this.before = before;
    this.atRuleKind = atRuleKind;
    this.name = name;
    if (kind === AT_RULE_BLOCK) {
      this.orderKey = vendorUnprefixed(name);
      this.role = atRuleRoleOfName(name, true, atRuleKind, this.orderKey);
    } else {
      this.orderKey = '';
      this.role = NO_ROLE;
    }
    this.anonymous = anonymous;
    this.preludeId = preludeId;
    // A conditional group is dropped when empty, and so is a named layer.
    this.droppable =
      atRuleKind === CONDITIONAL_GROUP || (atRuleKind === LAYER && !anonymous);
  }
}

/**
 * A child of a block that is neither a rule, an at-rule with a block, nor a
 * declaration: a comment or a statement at-rule. It takes an index in the arena
 * so that a block's children hold indices alone.
 */
export class NodeEntry {
  /** @type {typeof COMMENT | typeof AT_RULE_STATEMENT} what the entry is */
  kind;

  /** @type {ArenaIndex} the place of the entry in the arena, -1 until added */
  index = /** @type {ArenaIndex} */ (-1);

  /** @type {string | null} the whitespace before the node, see `BlockRecord#before` */
  before;

  /** @type {number} the category of the at-rule, NO_AT_RULE for a comment */
  atRuleKind;

  /** @type {string} the folded name of an at-rule, '' for a comment */
  name;

  /** @type {string} the kind its order is kept within, see `BlockRecord#orderKey`; '' for a comment */
  orderKey;

  /** @type {number} the role of an at-rule, NO_ROLE for a comment */
  role;

  /** @type {boolean} whether a layer statement is anonymous */
  anonymous;

  /** @type {number} the interned id of the at-rule's prelude, or NO_PRELUDE */
  preludeId;

  /**
   * The arena index of the record whose raws a merged entry prints, or -1 for
   * an entry that keeps its own raws. Every record shape holds it.
   *
   * @type {number}
   */
  template = -1;

  /** @type {string} the text of a comment, '' for an at-rule */
  text;

  /** @type {boolean} whether a comment is important, which the merge keeps */
  important;

  /**
   * The whitespace between an at-rule's prelude and its semicolon, or null.
   * A comment has none.
   *
   * @type {string | null}
   */
  between = null;

  /**
   * The whitespace between an at-rule's name and its prelude, or null.
   *
   * @type {string | null}
   */
  afterName = null;

  /**
   * The list of the text as written, when the identity fields do not spell it;
   * -1 when they do. Set at the build, and reset by every edit of the identity.
   *
   * @type {TokenListId | -1}
   */
  writtenList = -1;
  /**
   * Whether an edit wrote the prelude, so write-back assigns its text to the
   * node. The list of the prelude is `preludeId`.
   *
   * @type {boolean}
   */
  marked = false;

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
  constructor(
    kind,
    before,
    atRuleKind,
    name,
    anonymous,
    preludeId,
    text = '',
    important = false
  ) {
    this.kind = kind;
    this.before = before;
    this.atRuleKind = atRuleKind;
    this.name = name;
    if (kind === AT_RULE_STATEMENT) {
      this.orderKey = vendorUnprefixed(name);
      this.role = atRuleRoleOfName(name, false, atRuleKind, this.orderKey);
    } else {
      this.orderKey = '';
      this.role = NO_ROLE;
    }
    this.anonymous = anonymous;
    this.preludeId = preludeId;
    this.text = text;
    this.important = important;
  }
}
