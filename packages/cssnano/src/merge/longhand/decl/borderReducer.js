import cssnanoUtils from '#utils';
import { isCssWideKeyword, isInitialKeyword } from '../isCssWideKeyword.js';
import {
  candidateLimit,
  discardOverriddenInList,
} from './overriddenDeclarations.js';
import minifyTrbl from '../minifyTrbl.js';
import minifyWidthStyleColor from '../minifyWsc.js';
import { expandFourSides } from '../parseTrbl.js';
import parseWidthStyleColor from '../parseWsc.js';
import {
  componentTexts,
  declarationTokens,
  splitComponents,
} from '../componentRanges.js';
import { hasHack } from '#stylehacks';
import hasSubstitution from '../hasSubstitution.js';
import canExplode from '../canExplode.js';
import { isFallback, mergeBlockingSupport } from '../isFallback.js';
import {
  isValidWidthStyleColor,
  namesComponent,
  specifiesComponent,
} from '../validateWsc.js';
import { borderPrecedence } from './borderPrecedence.js';
import {
  allPhysicalBorderProperties,
  allSidesBorderShorthands,
  borderAndSideShorthands,
  allBorderShorthands,
  sides,
  lineInitials,
  widthStyleColor as components,
} from './borderData.js';
import { canReadKeywords, withInitialValues } from './borderInitial.js';
import {
  applyBestCandidate,
  generateCandidates,
  selectBestCandidate,
} from './borderCandidates.js';

const { asciiLowerCase } = cssnanoUtils;
/** @import {BlockDeclarations, DeclarationItem} from '../blockDeclarations.js'; */
/** @import {ValueComponent} from '../componentRanges.js' */

/**
 * @param {DeclarationItem} declaration
 * @return {boolean}
 */
function borderBrowserKeeps(declaration) {
  if (isCssWideKeyword(declaration.value)) {
    return true;
  }
  const prop = asciiLowerCase(declaration.prop);
  const tokens = declarationTokens(declaration);
  if (borderAndSideShorthands.has(prop)) {
    return parseWidthStyleColor(declaration.value, tokens) !== null;
  }
  const component = /** @type {string} */ (prop.split('-').at(-1));
  if (!allSidesBorderShorthands.has(prop)) {
    return specifiesComponent(declaration.value, tokens, component);
  }
  const parts = splitComponents(declaration.value, tokens);
  if (parts.length > sides.length) return false;
  return expandFourSides(parts).every((part) =>
    namesComponent(part, component)
  );
}

/**
 * @param {BlockDeclarations} list
 * @param {number} position
 */
function normalizeBorderSingleton(list, position) {
  const d = list.at(position);
  if (hasHack(d.before, d.prop, d.value) || !canExplode(d)) return;
  const p = asciiLowerCase(d.prop);
  if (borderAndSideShorthands.has(p)) {
    list.rewrite(
      position,
      p,
      minifyWidthStyleColor(d.value, declarationTokens(d))
    );
  } else if (allSidesBorderShorthands.has(p)) {
    list.rewrite(position, p, minifyTrbl(componentTexts(d)));
  }
}

/**
 * An author rarely writes a fallback for ubiquitous syntax such as `rgba()`
 * under another property, so only merge-blocking support makes one there.
 * A shorthand the plugin created stands for the author's own longhands,
 * which may have had a same-property fallback.
 *
 * @param {BlockDeclarations} list
 * @param {number} prev
 * @param {number} d
 * @param {ReadonlySet<string>} features the features every target supports
 * @return {boolean}
 */
function isDeclarationFallback(list, prev, d, features) {
  const earlier = list.at(prev);
  const later = list.at(d);
  if (
    later.inheritedSupport !== null ||
    asciiLowerCase(earlier.prop) === asciiLowerCase(later.prop)
  ) {
    return isFallback(earlier, later, features);
  }
  return (
    mergeBlockingSupport(later, features).size > 0 &&
    isFallback(earlier, later, features)
  );
}

/**
 * @typedef {object} SegmentState
 * @property {string[]} cells
 * @property {(ValueComponent | undefined)[]} cellComponents
 * @property {Set<number>[]} cellHistory
 * @property {Set<number>} touched
 * @property {Set<number>} barrierCells
 * @property {Set<number>} fallbacks
 * @property {boolean} resetFound
 */

/**
 * @param {BlockDeclarations} list
 * @param {number} idx
 * @param {number} d - the declaration's position
 * @param {string} value
 * @param {ValueComponent | undefined} part the component `value` is, when the
 * declaration's value split into components
 * @param {boolean} isBarrier
 * @param {SegmentState} state
 * @param {ReadonlySet<string>} features the features every target supports
 */
function updateCell(list, idx, d, value, part, isBarrier, state, features) {
  const history = state.cellHistory[idx];
  for (const prev of history) {
    // A known fallback stays one, so it needs no second check.
    if (state.fallbacks.has(prev)) continue;
    if (isDeclarationFallback(list, prev, d, features))
      state.fallbacks.add(prev);
  }
  if (isBarrier) {
    state.barrierCells.add(idx);
  } else {
    state.barrierCells.delete(idx);
    state.cells[idx] = value;
    state.cellComponents[idx] = part;
  }
  // Past candidateLimit a fallback is missed, which only keeps a declaration,
  // and the history comparison stays bounded per cell.
  if (history.size < candidateLimit) history.add(d);
  state.touched.add(idx);
}

/**
 * @param {BlockDeclarations} list
 * @param {number} position
 * @param {SegmentState} state
 * @param {ReadonlySet<string>} features the features every target supports
 */
function applySegmentDeclaration(list, position, state, features) {
  const d = withInitialValues(list.at(position));
  const prop = asciiLowerCase(d.prop);
  const tokens = declarationTokens(d);
  // Segment members passed the family guard: explodable, or `initial`.
  const isBarrier = hasSubstitution(d.value, tokens);

  if (borderAndSideShorthands.has(prop)) {
    const isB = prop === 'border';
    const sList = isB ? [0, 1, 2, 3] : [sides.indexOf(prop.slice(7))];
    const parsed = parseWidthStyleColor(d.value, tokens);
    // borderBrowserKeeps gated this declaration; a null here would mean an ignored
    // value flowing into cell state, so never name components from it.
    if (!parsed) return;
    const { width: w, style: st, color: clr, parts } = parsed;
    const triple = [
      w || lineInitials[0],
      st || lineInitials[1],
      clr || lineInitials[2],
    ];
    const componentParts = [parts.width, parts.style, parts.color];
    for (const s of sList) {
      for (let c = 0; c < 3; c++) {
        updateCell(
          list,
          s * 3 + c,
          position,
          triple[c],
          componentParts[c],
          isBarrier,
          state,
          features
        );
      }
    }
    if (isB && !isBarrier && isValidWidthStyleColor(parsed))
      state.resetFound = true;
  } else if (allSidesBorderShorthands.has(prop)) {
    const c = components.indexOf(prop.slice(7));
    const parts = expandFourSides(splitComponents(d.value, tokens));
    for (let s = 0; s < 4; s++) {
      updateCell(
        list,
        s * 3 + c,
        position,
        parts[s]?.raw,
        parts[s],
        isBarrier,
        state,
        features
      );
    }
  } else {
    const [sName, cName] = prop.slice(7).split('-');
    const s = sides.indexOf(sName);
    const c = components.indexOf(cName);
    if (s !== -1 && c !== -1) {
      const parts = splitComponents(d.value, tokens);
      updateCell(
        list,
        s * 3 + c,
        position,
        d.value,
        parts.length === 1 ? parts[0] : undefined,
        isBarrier,
        state,
        features
      );
    }
  }
}

/**
 * @param {BlockDeclarations} list
 * @param {number[]} segment
 * @param {ReadonlySet<string>} features the features every target supports
 * @return {SegmentState}
 */
function analyzeSegment(list, segment, features) {
  /** @type {SegmentState} */
  const state = {
    cells: Array.from({ length: 12 }, () => ''),
    cellComponents: Array.from({ length: 12 }),
    cellHistory: Array.from({ length: 12 }, () => new Set()),
    touched: new Set(),
    barrierCells: new Set(),
    fallbacks: new Set(),
    resetFound: false,
  };
  for (const position of segment) {
    applySegmentDeclaration(list, position, state, features);
  }
  return state;
}

/**
 * @param {BlockDeclarations} list
 * @param {number[]} segment
 * @param {boolean} lane
 * @param {boolean} keepBorder whether a `border` must stay for its other resets
 * @param {ReadonlySet<string>} features the features every target supports
 */
function reduceSegment(list, segment, lane, keepBorder, features) {
  if (segment.length === 0) return;
  if (segment.length === 1) {
    const position = segment[0];
    const d = list.at(position);
    if (allSidesBorderShorthands.has(asciiLowerCase(d.prop))) {
      list.rewrite(position, d.prop, minifyTrbl(componentTexts(d)));
    }
    return;
  }

  const state = analyzeSegment(list, segment, features);
  if (state.touched.size === 0) return;

  const candidates = generateCandidates(state, lane, list, features);

  const best = selectBestCandidate(
    list,
    candidates,
    state.cellHistory,
    state.fallbacks,
    state.touched,
    lane,
    segment,
    keepBorder
  );
  if (!best) return;

  applyBestCandidate(list, best, segment, lane);
}

/**
 * @param {BlockDeclarations} list
 * @param {readonly number[]} laneDecls
 * @param {boolean} lane
 * @param {boolean} keepBorder whether a `border` must stay for its other resets
 * @param {ReadonlySet<string>} features the features every target supports
 */
function processLane(list, laneDecls, lane, keepBorder, features) {
  /** @type {number[]} */
  let segment = [];

  for (const position of laneDecls) {
    const d = list.at(position);
    if (
      hasHack(d.before, d.prop, d.value) ||
      !(canExplode(d) || isInitialKeyword(d.value))
    ) {
      if (segment.length) {
        reduceSegment(list, segment, lane, keepBorder, features);
        segment = [];
      }
      continue;
    }
    segment.push(position);
  }

  if (segment.length) {
    reduceSegment(list, segment, lane, keepBorder, features);
  }
}

/**
 * @param {BlockDeclarations} list
 * @param {number[]} decls - positions in `list`
 * @param {boolean} hasForeignBorder
 * @param {boolean} keepBorder whether a `border` must stay for its other resets
 * @param {ReadonlySet<string>} features the features every target supports
 * @return {void}
 */
export function reduceBorder(
  list,
  decls,
  hasForeignBorder,
  keepBorder,
  features
) {
  if (hasForeignBorder) return;

  if (
    decls.length === 0 ||
    !canReadKeywords(list, decls, features) ||
    decls.some((position) => {
      const d = list.at(position);
      const p = asciiLowerCase(d.prop);
      const isCustomShorthand =
        allBorderShorthands.has(p) &&
        hasSubstitution(d.value, declarationTokens(d));
      return (
        isCustomShorthand ||
        (!hasHack(d.before, d.prop, d.value) && !borderBrowserKeeps(d))
      );
    })
  )
    return;

  discardOverriddenInList(
    list,
    decls,
    features,
    allPhysicalBorderProperties,
    borderPrecedence
  );

  const live = decls.filter((p) => !list.at(p).removed);
  if (live.length <= 1) {
    if (live[0] !== undefined) normalizeBorderSingleton(list, live[0]);
    return;
  }

  for (const lane of [false, true]) {
    const laneDecls = live.filter(
      (p) => Boolean(list.at(p).important) === lane && !list.at(p).removed
    );
    if (laneDecls.length) {
      processLane(list, laneDecls, lane, keepBorder, features);
    }
  }
}
