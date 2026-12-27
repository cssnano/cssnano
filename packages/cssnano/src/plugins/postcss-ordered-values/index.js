import {
  isFunction,
  isIdent,
  joinSlots,
  name as termName,
  tokenizeValue,
} from './lib/tokenize.js';
import { normalizeGridColumnRow } from './rules/grid.js';
import keywordGroups from './rules/keywordGroups.json' with { type: 'json' };
import animation from './rules/animation.js';
import { normalizeTextDecoration } from './rules/textDecoration.js';
import { normalizeBorder, normalizeOutline } from './rules/border.js';
import boxShadow from './rules/boxShadow.js';
import transition from './rules/transition.js';
import listStyle from './rules/listStyle.js';
import column from './rules/columns.js';
import { normalizeTextEmphasis } from './rules/textEmphasis.js';
import cssnanoUtils from '#utils';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {Term} from './lib/tokenize.js' */
/** @import {Reducer, Stage, StageEntry} from '../../run/host.js' */
/** @typedef {(parsed: ReturnType<typeof tokenizeValue>) => CSSToken[] | null} Processor */

const { vendorUnprefixed } = cssnanoUtils;

/**
 * @param {(terms: Term[]) => CSSToken[] | null} normalizer
 * @return {Processor}
 */
const byTerms = (normalizer) => (parsed) => normalizer(parsed.terms);

/**
 * A rule for `slot1 || slot2 || ...` keywords and functions, the latter listed
 * as `name()`. The maps to slots are built once, when the module loads.
 *
 * @param {readonly (readonly string[])[]} groups
 * @return {Processor}
 */
const keywordRule = (groups) => {
  /** @type {Map<string, number>} */
  const slotOfKeyword = new Map();
  /** @type {Map<string, number>} */
  const slotOfFunction = new Map();
  for (const [slot, members] of groups.entries()) {
    for (const member of members) {
      if (member.endsWith('()')) {
        slotOfFunction.set(member.slice(0, -2), slot);
      } else {
        slotOfKeyword.set(member, slot);
      }
    }
  }
  return (parsed) => {
    /** @type {(CSSToken[] | undefined)[]} */
    const slots = Array.from({ length: groups.length });
    for (const term of parsed.terms) {
      let slot;
      if (isIdent(term)) {
        slot = slotOfKeyword.get(termName(term));
      } else if (isFunction(term)) {
        slot = slotOfFunction.get(termName(term));
      }
      if (slot === undefined || slots[slot] !== undefined) return null;
      slots[slot] = term.tokens;
    }
    return joinSlots(slots);
  };
};

const borderRule = byTerms(normalizeBorder);
const gridLineRule = byTerms((terms) => normalizeGridColumnRow(terms, 2));
const gridLonghandRule = byTerms((terms) => normalizeGridColumnRow(terms, 1));

const borderLikeProperties = [
  'border',
  'border-block',
  'border-inline',
  'border-block-end',
  'border-block-start',
  'border-inline-end',
  'border-inline-start',
  'border-top',
  'border-right',
  'border-bottom',
  'border-left',
  'column-rule',
];

/** Rules for values that are comma-separated lists, which may have several arguments. */
const listRules = new Set(['animation', 'box-shadow', 'transition']);

/** @type {Map<string, Processor>} */
const rules = new Map([
  ['animation', animation],
  ['box-shadow', boxShadow],
  ['transition', transition],
  ['columns', byTerms(column)],
  [
    'flex-flow',
    keywordRule([
      ['row', 'row-reverse', 'column', 'column-reverse'],
      ['nowrap', 'wrap', 'wrap-reverse'],
    ]),
  ],
  [
    'font-variant',
    keywordRule([
      ...keywordGroups['font-variant-ligatures'],
      [
        'small-caps',
        'all-small-caps',
        'petite-caps',
        'all-petite-caps',
        'unicase',
        'titling-caps',
      ],
      ...keywordGroups['font-variant-alternates'],
      ...keywordGroups['font-variant-numeric'],
      ...keywordGroups['font-variant-east-asian'],
      ['sub', 'super'],
      ['text', 'emoji', 'unicode'],
    ]),
  ],
  ['grid-column', gridLineRule],
  ['grid-row', gridLineRule],
  ['grid-row-start', gridLonghandRule],
  ['grid-row-end', gridLonghandRule],
  ['grid-column-start', gridLonghandRule],
  ['grid-column-end', gridLonghandRule],
  ['list-style', byTerms(listStyle)],
  ['outline', byTerms(normalizeOutline)],
  ['text-decoration', byTerms(normalizeTextDecoration)],
  ['text-emphasis', byTerms(normalizeTextEmphasis)],
]);
for (const property of borderLikeProperties) rules.set(property, borderRule);
for (const [property, groups] of Object.entries(keywordGroups)) {
  rules.set(property, keywordRule(groups));
}

/**
 * The reducer of one rule. A value with fewer than two terms, a comment, a bad
 * token, or several arguments outside a list rule stays as it is.
 *
 * @param {Processor} processor
 * @param {boolean} listRule
 * @return {Reducer}
 */
function ruleReducer(processor, listRule) {
  return (buffer) => {
    // The text precheck only skips a source value; an edited one is read from its tokens.
    if (!buffer.isEdited()) {
      const text = buffer.text();
      if (text.length < 2 || !/[, \t\n\r\f\/]/v.test(text)) return;
    }
    const parsed = tokenizeValue(buffer.tokens());
    if (
      parsed.terms.length < 2 ||
      parsed.abort ||
      (!listRule && parsed.arguments.length > 1)
    ) {
      return;
    }
    const processed = processor(parsed);
    if (processed !== null) {
      buffer.replaceAll(processed);
    }
  };
}

/** @type {Map<string, Reducer>} */
const reducers = new Map(
  [...rules].map(([name, processor]) => [
    name,
    ruleReducer(processor, listRules.has(name)),
  ])
);

/**
 * The reducer of a property. The rule is found by the name as written, then
 * in lower case, then without a vendor prefix.
 *
 * @param {string} property
 * @return {Reducer | null}
 */
function reducerOf(property) {
  const lower = property.toLowerCase();
  const vendor =
    property.charCodeAt(0) === 45 /* '-' */ &&
    property.charCodeAt(1) !== 45; /* '-' */
  return (
    reducers.get(property) ??
    reducers.get(lower) ??
    (vendor ? reducers.get(vendorUnprefixed(lower)) : undefined) ??
    null
  );
}

/** @type {Stage} */
const orderedValuesStage = { forProperty: reducerOf };

/** @satisfies {StageEntry} */
const orderedValues = { create: () => orderedValuesStage };

export { orderedValues as default };
