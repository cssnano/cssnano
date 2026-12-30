import cssnanoUtils from '#utils';
import { allColumnProps } from './decl/columns.js';
import { addBoxDeclaration } from './decl/boxReducer.js';
import { aliasedGroup, boxProperties } from './decl/boxGroups.js';
import {
  allPhysicalBorderProperties,
  allRadiusProperties,
} from './decl/borderData.js';
import { alignmentFamilyOf } from './decl/alignmentForms.js';
import { pairFamiliesOf } from './decl/pairForms.js';
import {
  addFamilyDeclaration,
  createContainerState,
  reduceClassifiedContainer,
} from './classifiedReducers.js';
/** @import {BoxSupport} from './targetSupport.js' */
/** @import {RunContext} from '../../run/runContext.js' */
import { discardOverriddenDeclarations } from './decl/overriddenDeclarations.js';
import { discardRedundantBackgroundLonghands } from './decl/backgroundOverrides.js';
import { isAll } from './decl/importanceLanes.js';
import {
  foldableShorthands,
  foldContainerDeclarations,
  foldShorthandDeclaration,
} from './minifyShorthand.js';
import { blockedShorthands } from './shorthandResets.js';
import { RUN_END } from './blockDeclarations.js';
import { declarationsFromRecords } from './recordDeclarations.js';
import { firstDeclaration } from '../../ir/blockChildren.js';
import { commitDeclarations } from '../../ir/arenaEdits.js';
import { AT_RULE_BLOCK, RULE } from '../../ir/blockRecord.js';

const { asciiLowerCase } = cssnanoUtils;

/** @import {BlockDeclarations} from './blockDeclarations.js'; */
/** @import {BlockRecords} from '../../ir/blockRecords.js'; */
/** @import {ArenaIndex} from '../../ir/blockRecord.js'; */

/**
 * A block of a round: its list, and the arena index of the block or rule the
 * list was read from.
 *
 * @typedef {{container: ArenaIndex, list: BlockDeclarations}} Block
 */

/**
 * Classifies a single declaration into the container accumulation state.
 *
 * @param {BlockDeclarations} list
 * @param {number} child - the position of the declaration in `list`
 * @param {string} prop
 * @param {number} laneIndex
 * @param {Parameters<typeof reduceClassifiedContainer>[1]} state
 * @param {LonghandRound} context
 * @return {void}
 */
function classifyDeclaration(list, child, prop, laneIndex, state, context) {
  // Families the targets cannot parse are not collected, so they stay as written.
  for (const pair of pairFamiliesOf(prop)) {
    if (context.pairShorthands.has(pair.shorthand)) {
      addFamilyDeclaration(state, pair, child, laneIndex);
    }
  }
  if (prop.startsWith('border')) {
    if (allRadiusProperties.has(prop)) {
      state.borderRadiusDecls.push(child);
      state.borderRadiusLanes[laneIndex].push(child);
    } else if (allPhysicalBorderProperties.has(prop)) {
      state.borderDeclarations.push(child);
    } else {
      // A logical side may be shortened, and still is foreign to the sides.
      if (!foldableShorthands.has(prop)) state.hasForeignBorder = true;
      foldShorthandDeclaration(list, child, prop);
    }
    return;
  }
  if (prop.startsWith('column')) {
    if (allColumnProps.has(prop)) {
      state.columnDecls.push(child);
      state.columnLanes[laneIndex].push(child);
    } else {
      foldShorthandDeclaration(list, child, prop);
    }
    return;
  }
  const boxProperty = boxProperties.get(prop);
  const boxGroup = boxProperty?.family.group ?? aliasedGroup(prop);
  if (boxGroup) {
    addBoxDeclaration(state, child, boxProperty, boxGroup, laneIndex);
    foldShorthandDeclaration(list, child, prop);
    return;
  }
  // Only when every target supports place-* may one be synthesized.
  const alignmentFamily = context.placeShorthands
    ? alignmentFamilyOf(prop)
    : undefined;
  foldShorthandDeclaration(list, child, prop);
  if (
    alignmentFamily &&
    !context.blockedShorthands.has(alignmentFamily.shorthand)
  ) {
    addFamilyDeclaration(state, alignmentFamily, child, laneIndex);
  }
}

/**
 * Writes a block's list back to its records.
 *
 * @param {BlockRecords} records
 * @param {Block} block
 * @param {LonghandRound} context
 * @return {void}
 */
function commitBlock(records, block, context) {
  commitDeclarations(records, context.run, block.container, block.list);
}

/**
 * Classifies declarations within a block and runs reducers.
 * @param {BlockRecords} records
 * @param {Block} block
 * @param {boolean} styleRule whether the block is a style rule
 * @param {LonghandRound} context
 * @return {void}
 */
function processContainer(records, block, styleRule, context) {
  const { list } = block;
  // Before classification, so the family reducers never see removed items.
  // Style rules only: at-rule descriptors follow their own validity rules.
  if (styleRule) {
    discardOverriddenDeclarations(list, context.features);
    discardRedundantBackgroundLonghands(list, context.features);
  }

  // Reducers remove items, so reduce only after the loop has read them all.
  const runs = [];
  let state = createContainerState();
  for (const entry of list.chain) {
    // Declarations after a nested rule cascade after its declarations, so a
    // shorthand merged across it would override them. A value kept as written
    // bounds the run the same way.
    if (entry === RUN_END || list.at(entry).kept) {
      runs.push(state);
      state = createContainerState();
      continue;
    }
    const child = list.at(entry);
    if (child.removed) continue;
    const laneIndex = child.important ? 1 : 0;
    if (isAll(child)) {
      state.hasForeignBorder = true;
      if (state.boxes) {
        for (const box of state.boxes.values())
          box.lanes[laneIndex].push(entry);
      }
      state.borderRadiusLanes[laneIndex].push(entry);
      state.columnLanes[laneIndex].push(entry);
      for (const family of state.families?.values() ?? []) {
        family.lanes[laneIndex].push(entry);
      }
      continue;
    }

    classifyDeclaration(
      list,
      entry,
      asciiLowerCase(child.prop),
      laneIndex,
      state,
      context
    );
  }

  runs.push(state);
  for (const run of runs) reduceClassifiedContainer(block, run, context);
  commitBlock(records, block, context);
}

/** The longhand round of one run: the targets' tables and the blocked shorthands. */
export class LonghandRound {
  /**
   * @param {boolean} placeShorthands
   * @param {BoxSupport} boxSupport
   * @param {ReadonlySet<string>} pairShorthands
   * @param {RunContext} run the run whose tables and features the rounds read
   * @param {BlockRecords} records the run's records as built
   */
  constructor(placeShorthands, boxSupport, pairShorthands, run, records) {
    this.placeShorthands = placeShorthands;
    this.boxSupport = boxSupport;
    this.blockedShorthands = blockedShorthands(records, run);
    this.pairShorthands = pairShorthands.difference(this.blockedShorthands);
    this.features = run.features;
    this.run = run;
  }

  /**
   * Folds and commits the root's own declarations.
   * @param {BlockRecords} records
   * @return {void}
   */
  root(records) {
    const root = /** @type {ArenaIndex} */ (records.root.index);
    const list = declarationsFromRecords(records, this.run, root);
    foldContainerDeclarations(list, list.chain);
    commitBlock(records, { container: root, list }, this);
  }

  /**
   * The first pass: reduces a rule or at-rule block that holds a declaration.
   * Other entries are left alone.
   * @param {BlockRecords} records
   * @param {ArenaIndex} index the entry the pass reaches
   * @return {void}
   */
  first(records, index) {
    this.#reduce(records, index);
  }

  /**
   * The second pass: reduces a block again. A block whose declarations and
   * child links the build and merge left as they were is skipped, since the
   * first pass already reduced it with the same facts.
   * @param {BlockRecords} records
   * @param {ArenaIndex} index the entry the pass reaches
   * @return {void}
   */
  second(records, index) {
    if (
      !records.declarationStamps.isTouched(index) &&
      !records.links.isEdited(index)
    ) {
      return;
    }
    this.#reduce(records, index);
  }

  /**
   * @param {BlockRecords} records
   * @param {ArenaIndex} index
   * @return {void}
   */
  #reduce(records, index) {
    const record = records.entry(index);
    if (record.kind !== RULE && record.kind !== AT_RULE_BLOCK) return;
    if (firstDeclaration(records, index) === undefined) return;
    processContainer(
      records,
      {
        container: index,
        list: declarationsFromRecords(records, this.run, index),
      },
      record.kind === RULE,
      this
    );
  }
}

/**
 * Canonicalizes the blocks a record chain holds, in document order: each rule
 * and at-rule block that holds a declaration, then the blocks it nests.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} index the block whose chain is walked
 * @param {LonghandRound} round
 * @return {void}
 */
function canonicalizeChildren(records, index, round) {
  for (
    let entry = records.links.firstChild(index);
    entry !== -1;
    entry = records.links.nextSibling(entry)
  ) {
    const record = records.entry(entry);
    if (record.kind !== RULE && record.kind !== AT_RULE_BLOCK) continue;
    round.first(records, entry);
    canonicalizeChildren(records, entry, round);
  }
}

/**
 * The longhand round on the records: the root's own declarations are folded,
 * then every block that holds a declaration.
 *
 * @param {BlockRecords} records
 * @param {LonghandRound} round a round made with the records' run
 * @return {void}
 */
export function canonicalizeRecords(records, round) {
  round.root(records);
  canonicalizeChildren(
    records,
    /** @type {ArenaIndex} */ (records.root.index),
    round
  );
}
