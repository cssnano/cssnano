import { isFunction, isIdent, joinSlots, name } from '../lib/tokenize.js';
import keywordGroups from './keywordGroups.json' with { type: 'json' };

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {Term} from '../lib/tokenize.js' */

/** @typedef {{ kind: 'ident' | 'func', names: readonly string[] }} SlotSpec */

/** @type {readonly SlotSpec[]} */
const alternatesSlots = [
  { kind: 'func', names: ['stylistic'] },
  { kind: 'ident', names: ['historical-forms'] },
  { kind: 'func', names: ['styleset'] },
  { kind: 'func', names: ['character-variant'] },
  { kind: 'func', names: ['swash'] },
  { kind: 'func', names: ['ornaments'] },
  { kind: 'func', names: ['annotation'] },
];

/** @type {readonly SlotSpec[]} */
const fontVariantSlots = [
  ...keywordGroups['font-variant-ligatures'].map((names) => ({
    kind: /** @type {const} */ ('ident'),
    names,
  })),
  {
    kind: 'ident',
    names: [
      'small-caps',
      'all-small-caps',
      'petite-caps',
      'all-petite-caps',
      'unicase',
      'titling-caps',
    ],
  },
  ...alternatesSlots,
  ...keywordGroups['font-variant-numeric'].map((names) => ({
    kind: /** @type {const} */ ('ident'),
    names,
  })),
  ...keywordGroups['font-variant-east-asian'].map((names) => ({
    kind: /** @type {const} */ ('ident'),
    names,
  })),
  { kind: 'ident', names: ['sub', 'super'] },
  { kind: 'ident', names: ['text', 'emoji', 'unicode'] },
];

/**
 * Builds a normalizer for a sequence of mutually exclusive keyword and
 * function groups joined by `||`.
 *
 * @param {readonly SlotSpec[]} specs
 * @return {(terms: Term[]) => CSSToken[] | null}
 */
function buildVariantNormalizer(specs) {
  /** @type {Map<string, number>} */
  const identSlots = new Map();
  /** @type {Map<string, number>} */
  const funcSlots = new Map();

  for (const [slot, spec] of specs.entries()) {
    const map = spec.kind === 'func' ? funcSlots : identSlots;
    for (const keyword of spec.names) {
      map.set(keyword, slot);
    }
  }

  return (terms) => {
    /** @type {(CSSToken[] | undefined)[]} */
    const slots = Array.from({ length: specs.length });
    for (const term of terms) {
      let slot = -1;
      if (isIdent(term)) {
        slot = identSlots.get(name(term)) ?? -1;
      } else if (isFunction(term)) {
        slot = funcSlots.get(name(term)) ?? -1;
      }
      if (slot === -1 || slots[slot] !== undefined) {
        return null;
      }
      slots[slot] = term.tokens;
    }
    return joinSlots(slots);
  };
}

const normalizeFontVariantAlternates = buildVariantNormalizer(alternatesSlots);
const normalizeFontVariant = buildVariantNormalizer(fontVariantSlots);

export { normalizeFontVariant, normalizeFontVariantAlternates };
