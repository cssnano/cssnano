import { isFunction, isIdent, joinSlots, name } from '../lib/tokenize.js';
import keywordGroups from './keywordGroups.json' with { type: 'json' };

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {Term} from '../lib/tokenize.js' */

// font-variant: [ <ligatures> ] || <caps> || [ <alternates> ] || [ <numeric> ] || [ <east-asian> ] || <position> || <emoji>
// https://www.w3.org/TR/css-fonts-4/#font-variant-prop

/** Each component of the shorthand, as its own `||` groups. */
const components = [
  keywordGroups['font-variant-ligatures'],
  [
    [
      'small-caps',
      'all-small-caps',
      'petite-caps',
      'all-petite-caps',
      'unicase',
      'titling-caps',
    ],
  ],
  keywordGroups['font-variant-alternates'],
  keywordGroups['font-variant-numeric'],
  keywordGroups['font-variant-east-asian'],
  [['sub', 'super']],
  [['text', 'emoji', 'unicode']],
];

/** @typedef {{ slot: number, component: number }} Place */

/** @type {Map<string, Place>} */
const placeOfKeyword = new Map();
/** @type {Map<string, Place>} */
const placeOfFunction = new Map();
let slotCount = 0;
for (const [component, groups] of components.entries()) {
  for (const members of groups) {
    const place = { slot: slotCount++, component };
    for (const member of members) {
      if (member.endsWith('()')) {
        placeOfFunction.set(member.slice(0, -2), place);
      } else {
        placeOfKeyword.set(member, place);
      }
    }
  }
}

/** @param {Term} term @return {Place | undefined} */
function placeOf(term) {
  if (isIdent(term)) return placeOfKeyword.get(name(term));
  if (isFunction(term)) return placeOfFunction.get(name(term));
  return undefined;
}

/**
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
export function normalizeFontVariant(terms) {
  /** @type {(CSSToken[] | undefined)[]} */
  const slots = Array.from({ length: slotCount });
  /** @type {Set<number>} */
  const started = new Set();
  let current = -1;
  for (const term of terms) {
    const place = placeOf(term);
    if (place === undefined || slots[place.slot] !== undefined) return null;
    // The keywords of a component are contiguous, so nothing else can split
    // them. Reordering a split component would make an invalid value valid.
    if (place.component !== current) {
      if (started.has(place.component)) return null;
      started.add(place.component);
      current = place.component;
    }
    slots[place.slot] = term.tokens;
  }
  return joinSlots(slots);
}
