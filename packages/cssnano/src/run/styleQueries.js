import cssnanoUtils from '#utils';
import { AT_RULE_BLOCK, DECLARATION } from '../ir/blockRecord.js';
import {
  opensStyleQuery,
  styleQueryRanges,
} from '../values/styleQueryRanges.js';

/** @import {ArenaIndex} from '../ir/blockRecord.js' */
/** @import {BlockRecords} from '../ir/blockRecords.js' */
/** @import {TokenListId, TokenLists} from '../ir/tokenLists.js' */

const { decoded } = cssnanoUtils;

/**
 * The style queries of a stylesheet that test a custom property it declares:
 * the lists that hold one, and the names of the custom properties and
 * descriptors whose tokens a query compares.
 *
 * @typedef {{lists: Set<TokenListId>, properties: Set<string>}} StyleQueries
 */

/**
 * The declared values of each custom property that the stylesheet declares or
 * registers.
 *
 * @param {BlockRecords} records
 * @param {TokenLists} tokenLists
 * @return {Map<string, Set<TokenListId>>}
 */
function customPropertyValues(records, tokenLists) {
  /** @type {Map<string, Set<TokenListId>>} */
  const valuesByName = new Map();
  for (let index = 0; index < records.entryCount(); index++) {
    const entry = records.entry(/** @type {ArenaIndex} */ (index));
    if (entry.kind === DECLARATION && entry.keys.custom) {
      const { key } = entry.keys;
      const values = valuesByName.get(key);
      if (values === undefined) {
        valuesByName.set(key, new Set([entry.valueList]));
      } else {
        values.add(entry.valueList);
      }
    } else if (entry.kind === AT_RULE_BLOCK && entry.name === 'property') {
      const prelude = /** @type {TokenListId} */ (entry.preludeId);
      for (const token of tokenLists.get(prelude)) {
        const name = decoded(token);
        if (!valuesByName.has(name)) valuesByName.set(name, new Set());
      }
    }
  }
  return valuesByName;
}

/**
 * Finds the style queries of a stylesheet, in `@container` preludes and in
 * `if()`. A query compares an unregistered custom property token by token, so
 * a shorter spelling on one side would change what it matches. A query of a
 * property declared elsewhere is left out, since minifying that declaration on
 * its own shortens it the same way.
 *
 * @param {BlockRecords} records the records as built
 * @param {TokenLists} tokenLists the lists of the build, which hold every prelude and value
 * @param {StyleQueries} queries takes the queries
 * @return {void}
 */
export function findStyleQueries(records, tokenLists, queries) {
  const { lists, properties } = queries;
  /** @type {Map<string, Set<TokenListId>> | undefined} */
  let declared;
  for (let index = 0; index < tokenLists.length; index++) {
    const list = /** @type {TokenListId} */ (index);
    const tokens = tokenLists.get(list);
    if (!tokens.some(opensStyleQuery)) continue;
    declared ??= customPropertyValues(records, tokenLists);
    for (const [start, end] of styleQueryRanges(tokens)) {
      for (let at = start; at < end; at++) {
        const name = decoded(tokens[at]);
        if (!declared.has(name)) continue;
        properties.add(name);
        lists.add(list);
      }
    }
  }
  // A `var()` substitutes the tokens of the property it names. Iterating a set
  // also visits the names added on the way, so this follows chains of them.
  for (const property of properties) {
    for (const value of declared?.get(property) ?? []) {
      for (const token of tokenLists.get(value)) {
        const name = decoded(token);
        if (declared?.has(name)) properties.add(name);
      }
    }
  }
  // Every query of a registered property is held back, so its initial value is too.
  if (properties.size > 0) properties.add('initial-value');
}
