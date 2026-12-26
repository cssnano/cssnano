import { DECLARATION } from './blockRecord.js';
import { PropertyWrites } from './propertyWrites.js';
import { Effects } from './independence.js';

/** @import {BlockRecords} from './blockRecords.js' */
/** @import {ArenaIndex} from './blockRecord.js' */
/** @import {DeclarationRecord} from './declarationRecord.js' */
/** @import {TokenLists} from './tokenLists.js' */

const STALE_KEYS =
  'declaration keys of a rule record are out of step with its chain';
const STALE_WRITES =
  'the writes of a rule record are out of step with its declarations';
const STALE_EFFECTS =
  'the effects of a rule record are out of step with its declarations';

/**
 * @typedef {object} RuleDeclarationKeys
 * @property {readonly ArenaIndex[]} kept the indices of the declarations of the rule, in order
 * @property {ReadonlySet<number>} keySet the ids of the declarations
 * @property {PropertyWrites | undefined} writes the writes of `kept`, numbered by position; undefined until a caller asks
 * @property {Effects | undefined} effects what `kept` sets and rolls back; undefined until a caller asks, and then `writes` is its writes
 */

/** @typedef {RuleDeclarationKeys & {writes: PropertyWrites}} ReceivingDeclarations */

/**
 * How often one kind of rebuild ran, and how many chain entries or writes it
 * walked. Only tests read them; the cache never reads them to decide.
 *
 * @typedef {{rebuilds: number, walked: number}} RebuildCount
 */

/**
 * @typedef {object} RebuildCounts
 * @property {RebuildCount} keys entries rebuilt by `keysOf`
 * @property {RebuildCount} receiving entries rebuilt by `receivingOf`
 * @property {RebuildCount} writes writes built by `receivingOf`
 */

/**
 * The declarations of each container, kept beside the arena's records. An
 * entry is built at the declaration stamp of its container, and it is stale
 * once a declaration joins or leaves the chain. The arrays are indexed by
 * entry, so the cache keeps no reference to the arena or its links.
 */
export class DeclarationCache {
  /** @type {(RuleDeclarationKeys | undefined)[]} the declarations of each container, undefined until built */
  #entries = [];

  /** @type {number[]} the declaration stamp each entry was built at, -1 before the first build */
  #builtAt = [];

  /** @type {boolean} whether a cached answer is compared with a fresh walk, fixed at construction */
  #checks;

  /** @type {TokenLists} the run's token lists, which the values of the declarations name */
  #tokenLists;

  /**
   * @param {boolean} consistencyChecks
   * @param {TokenLists} tokenLists
   */
  constructor(consistencyChecks, tokenLists) {
    this.#checks = consistencyChecks;
    this.#tokenLists = tokenLists;
  }

  /** @type {RebuildCounts} the rebuilds each reader ran */
  #rebuilds = {
    keys: { rebuilds: 0, walked: 0 },
    receiving: { rebuilds: 0, walked: 0 },
    writes: { rebuilds: 0, walked: 0 },
  };

  /** @return {RebuildCounts} the rebuilds this cache ran, for tests and the perf file */
  get rebuilds() {
    return this.#rebuilds;
  }

  /** Gives the next entry of the arena an empty cache. */
  grow() {
    this.#entries.push(undefined);
    this.#builtAt.push(-1);
  }

  /**
   * The declarations of the container at `index`, in chain order. A stale
   * entry is rebuilt from the chain.
   *
   * @param {BlockRecords} records the arena that holds the container's children
   * @param {ArenaIndex} index an index that the arena gave
   * @return {RuleDeclarationKeys}
   */
  keysOf(records, index) {
    return this.#refresh(records, index, this.#rebuilds.keys);
  }

  /**
   * The declarations of the container at `index`, with the writes of `kept`
   * built on first asking. Under checks, the writes of an entry that already
   * has them are compared with a fresh build.
   *
   * @param {BlockRecords} records the arena that holds the container's children
   * @param {ArenaIndex} index an index that the arena gave
   * @return {ReceivingDeclarations}
   */
  receivingOf(records, index) {
    const entry = this.#refresh(records, index, this.#rebuilds.receiving);
    if (entry.writes === undefined) {
      const count = this.#rebuilds.writes;
      count.rebuilds++;
      count.walked += entry.kept.length;
      entry.writes = writesOfKept(records, entry.kept);
    } else if (this.#checks) {
      assertWritesFresh(records, entry);
    }
    return /** @type {ReceivingDeclarations} */ (entry);
  }

  /**
   * What the declarations of the container at `index` set and roll back, built
   * on first asking. Its writes become those of the entry. Under checks,
   * effects already built are compared with a fresh build.
   *
   * @param {BlockRecords} records the arena that holds the container's children
   * @param {ArenaIndex} index an index that the arena gave
   * @return {Effects}
   */
  effectsOf(records, index) {
    const entry = this.#refresh(records, index, this.#rebuilds.keys);
    if (entry.effects === undefined) {
      entry.effects = effectsOfKept(records, this.#tokenLists, entry.kept);
      entry.writes = entry.effects.writes;
    } else if (this.#checks) {
      assertEffectsFresh(records, this.#tokenLists, entry);
    }
    return entry.effects;
  }

  /**
   * Rebuilds the entry of `index` when it is stale, and checks it under
   * consistency checks. Both readers go through here, so this is the only
   * freshness test and the only rebuild.
   *
   * @param {BlockRecords} records
   * @param {ArenaIndex} index
   * @param {RebuildCount} count the counter of the reader that asks
   * @return {RuleDeclarationKeys}
   */
  #refresh(records, index, count) {
    const stamp = records.declarationStamps.stampOf(index);
    if (this.#builtAt[index] !== stamp) {
      count.rebuilds++;
      count.walked += records.links.childCount(index);
      /** @type {ArenaIndex[]} */
      const kept = [];
      const keySet = new Set();
      for (
        let entry = records.links.firstChild(index);
        entry !== -1;
        entry = records.links.nextSibling(entry)
      ) {
        const item = records.entry(entry);
        if (item.kind === DECLARATION) {
          kept.push(/** @type {ArenaIndex} */ (entry));
          keySet.add(item.id);
        }
      }
      this.#entries[index] = {
        kept,
        keySet,
        writes: undefined,
        effects: undefined,
      };
      this.#builtAt[index] = stamp;
    } else if (this.#checks) {
      assertKeysFresh(
        records,
        index,
        /** @type {RuleDeclarationKeys} */ (this.#entries[index])
      );
    }
    return /** @type {RuleDeclarationKeys} */ (this.#entries[index]);
  }

  /**
   * Extends the entry of `index` with a declaration linked last into it, when
   * the entry was built at the stamp the container had before the link. The
   * entry then moves to the stamp of the container after the link. A stale
   * entry is left for `keysOf` to rebuild.
   *
   * @param {ArenaIndex} index the container
   * @param {DeclarationRecord} declaration the declaration linked last
   * @param {number} before the declaration stamp of the container before the link
   * @param {number} after the declaration stamp of the container after the link
   * @return {void}
   */
  appended(index, declaration, before, after) {
    if (this.#builtAt[index] !== before) return;
    const entry = /** @type {RuleDeclarationKeys} */ (this.#entries[index]);
    /** @type {ArenaIndex[]} */ (entry.kept).push(
      /** @type {ArenaIndex} */ (declaration.index)
    );
    /** @type {Set<number>} */ (entry.keySet).add(declaration.id);
    if (entry.effects) entry.effects.add(this.#tokenLists, declaration);
    else entry.writes?.record(declaration.keys, entry.kept.length - 1);
    this.#builtAt[index] = after;
  }
}

/** @typedef {Pick<DeclarationCache, 'keysOf' | 'receivingOf' | 'effectsOf' | 'rebuilds'>} DeclarationCacheReader */

/**
 * The declarations of the rule at `index`, in chain order. The entry is the
 * cache's own, so the caller reads it and does not keep it across an edit of
 * the rule.
 *
 * @param {BlockRecords} records
 * @param {number} index an index that the arena gave
 * @return {RuleDeclarationKeys}
 */
export function declarationKeys(records, index) {
  records.rule(index);
  return records.declarations.keysOf(
    records,
    /** @type {ArenaIndex} */ (index)
  );
}

/**
 * The declarations of the rule at `index`, in chain order, with the writes that
 * name the last declaration of each property. The entry is the cache's own: a
 * caller reads it again after an edit and keeps nothing of it across one.
 *
 * @param {BlockRecords} records
 * @param {number} index an index that the arena gave
 * @return {ReceivingDeclarations}
 */
export function receivingDeclarations(records, index) {
  records.rule(index);
  return records.declarations.receivingOf(
    records,
    /** @type {ArenaIndex} */ (index)
  );
}

/**
 * The writes of the declarations `kept` names, numbered by their position.
 *
 * @param {BlockRecords} records
 * @param {readonly ArenaIndex[]} kept
 * @return {PropertyWrites}
 */
function writesOfKept(records, kept) {
  const writes = new PropertyWrites();
  for (let position = 0; position < kept.length; position++) {
    writes.record(
      /** @type {DeclarationRecord} */ (records.entry(kept[position])).keys,
      position
    );
  }
  return writes;
}

/**
 * The effects of the declarations `kept` names, added in one pass.
 *
 * @param {BlockRecords} records
 * @param {TokenLists} tokenLists
 * @param {readonly ArenaIndex[]} kept
 * @return {Effects}
 */
function effectsOfKept(records, tokenLists, kept) {
  const effects = new Effects();
  for (const index of kept) {
    effects.add(
      tokenLists,
      /** @type {DeclarationRecord} */ (records.entry(index))
    );
  }
  return effects;
}

/**
 * Under consistency checks, throws when the kept indices differ from the
 * declarations the chain holds, in order, or when the ids differ from theirs.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} index
 * @param {RuleDeclarationKeys} entry
 * @return {void}
 * @throws {Error} when the kept declarations are out of step with the chain
 */
function assertKeysFresh(records, index, entry) {
  const ids = new Set();
  let at = 0;
  for (
    let link = records.links.firstChild(index);
    link !== -1;
    link = records.links.nextSibling(link)
  ) {
    const item = records.entry(link);
    if (item.kind !== DECLARATION) continue;
    if (entry.kept[at++] !== link || !entry.keySet.has(item.id)) {
      throw new Error(STALE_KEYS);
    }
    ids.add(item.id);
  }
  if (at !== entry.kept.length || ids.size !== entry.keySet.size) {
    throw new Error(STALE_KEYS);
  }
}

/**
 * Under consistency checks, throws when the writes of an entry name a different
 * last declaration for any of its declarations than a fresh build does.
 *
 * @param {BlockRecords} records
 * @param {RuleDeclarationKeys} entry an entry whose writes are built
 * @return {void}
 * @throws {Error} when the writes are out of step with the declarations
 */
function assertWritesFresh(records, entry) {
  const fresh = writesOfKept(records, entry.kept);
  const writes = /** @type {PropertyWrites} */ (entry.writes);
  for (const index of entry.kept) {
    const { keys } = /** @type {DeclarationRecord} */ (records.entry(index));
    if (writes.lastConflict(keys) !== fresh.lastConflict(keys)) {
      throw new Error(STALE_WRITES);
    }
  }
}

/**
 * Under consistency checks, throws when the effects of an entry differ from a
 * fresh build: in the writes, the rollbacks or whether it is dependent.
 *
 * @param {BlockRecords} records
 * @param {TokenLists} tokenLists
 * @param {RuleDeclarationKeys} entry an entry whose effects are built
 * @return {void}
 * @throws {Error} when the effects are out of step with the declarations
 */
function assertEffectsFresh(records, tokenLists, entry) {
  assertWritesFresh(records, entry);
  const fresh = effectsOfKept(records, tokenLists, entry.kept);
  const effects = /** @type {Effects} */ (entry.effects);
  if (effects.dependent !== fresh.dependent) throw new Error(STALE_EFFECTS);
  for (const index of entry.kept) {
    const { keys } = /** @type {DeclarationRecord} */ (records.entry(index));
    if (effects.rollsBack(keys) !== fresh.rollsBack(keys)) {
      throw new Error(STALE_EFFECTS);
    }
  }
}
