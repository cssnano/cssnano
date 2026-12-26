import cssnanoUtils from '#utils';
import { DECLARATION } from '../../ir/blockRecord.js';
import { longhandsOf } from '../../ir/propertyTable.js';
import { cssWideKeywords } from '../../values/cssWideKeywords.js';
import { alignmentFamilies } from './decl/alignmentForms.js';
import { cellProperties } from './decl/borderData.js';
import { boxGroups } from './decl/boxGroups.js';
import { columnProperties } from './decl/columnsValue.js';
import { pairFamilies } from './decl/pairForms.js';
import { closingTokens } from './valueComponents.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {ArenaIndex} from '../../ir/blockRecord.js' */
/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {PropertyKeys} from '../../ir/propertyTable.js' */
/** @import {RunContext} from '../../run/runContext.js' */

const {
  asciiLowerCase,
  closeForOpening,
  decoded,
  isSubstitutionToken,
  isTrivia,
  TokenType,
} = cssnanoUtils;

const merged = [
  { shorthand: 'border', longhands: cellProperties },
  { shorthand: 'columns', longhands: columnProperties },
  ...pairFamilies,
  ...boxGroups.flatMap(({ physical, flow }) => [physical, ...flow]),
  ...Object.values(alignmentFamilies).map(({ shorthand, slots }) => ({
    shorthand,
    longhands: [...slots.keys()],
  })),
];

/**
 * The properties each merged shorthand resets besides the longhands it merges,
 * for the shorthands that have any.
 *
 * @type {Map<string, Set<string>>}
 */
const resets = new Map();
for (const { shorthand, longhands } of merged) {
  const own = new Set(longhands.flatMap((longhand) => longhandsOf(longhand)));
  const others = longhandsOf(shorthand).filter((name) => !own.has(name));
  if (others.length > 0) resets.set(shorthand, new Set(others));
}

/* None of the properties in `resets` is inherited, so `initial` and `unset`
 * give them the value the shorthand resets them to. */
const settingKeywords = cssWideKeywords.difference(
  new Set(['initial', 'unset'])
);

/**
 * Whether the value of `all` or of a shorthand may set what the shorthand
 * otherwise only resets: after a slash, through a substitution, or by a keyword
 * for every longhand. Inside a function, neither a slash nor a substitution can
 * reach the shorthand's own grammar.
 *
 * @param {readonly CSSToken[]} tokens
 * @return {boolean}
 */
function maySetResets(tokens) {
  const [first, ...rest] = tokens.filter((token) => !isTrivia(token));
  if (first?.[0] === TokenType.Ident && rest.length === 0) {
    return settingKeywords.has(asciiLowerCase(decoded(first)));
  }
  let depth = 0;
  for (const token of tokens) {
    const type = token[0];
    const isSlash = type === TokenType.Delim && token[1] === '/';
    if (depth === 0 && (isSlash || isSubstitutionToken(token))) return true;
    if (closeForOpening(type) !== undefined) depth++;
    else if (depth > 0 && closingTokens.has(type)) depth--;
  }
  return false;
}

const everyShorthand = [...resets.keys()];
/** @type {string[]} */
const noShorthands = [];

/**
 * The shorthands in `resets` whose every longhand a property sets.
 *
 * @param {PropertyKeys} keys
 * @return {string[]}
 */
function shorthandsSetBy(keys) {
  if ('all' in keys && keys.all) return everyShorthand;
  return 'name' in keys && resets.has(keys.name) ? [keys.name] : noShorthands;
}

/**
 * The shorthands whose other resets matter to the run: a merge that wrote one
 * would override a declaration, and one that dropped it would revive one. The
 * whole stylesheet counts, since one element can match several rules.
 *
 * @param {BlockRecords} records the records as built
 * @param {RunContext} run
 * @return {Set<string>}
 */
export function blockedShorthands(records, run) {
  /** @type {Set<string>} */
  const blocked = new Set();
  for (const keys of run.names.seen()) {
    if (!('name' in keys) || !keys.known) continue;
    for (const [shorthand, others] of resets) {
      if (keys.longhands.every(({ name }) => others.has(name))) {
        blocked.add(shorthand);
      }
    }
  }
  // The value of `all` or of a shorthand can set them without naming them.
  let index = 0;
  let entry = records.entry(/** @type {ArenaIndex} */ (index));
  while (entry !== undefined && blocked.size < resets.size) {
    if (entry.kind === DECLARATION) {
      const set = shorthandsSetBy(entry.keys);
      if (
        set.some((shorthand) => !blocked.has(shorthand)) &&
        maySetResets(run.tokenLists.get(entry.valueList))
      ) {
        for (const shorthand of set) blocked.add(shorthand);
      }
    }
    entry = records.entry(/** @type {ArenaIndex} */ (++index));
  }
  return blocked;
}
