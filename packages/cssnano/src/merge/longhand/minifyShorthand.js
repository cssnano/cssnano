import cssnanoUtils from '#utils';
import { hasHack } from '#stylehacks';
import { normalizeValue } from './minifyShorthandValues.js';
import { pairFamilies } from './decl/pairForms.js';
import { RUN_END } from './blockDeclarations.js';

/** @import {BlockDeclarations} from './blockDeclarations.js' */
/** @import {PairFamily} from './decl/pairForms.js' */

const { asciiLowerCase } = cssnanoUtils;

/**
 * Shorthand properties whose redundant axes, sides, or default components can be
 * algebraically folded in-place without inter-declaration data dependencies.
 */
export const foldableShorthands = new Set([
  'aspect-ratio',
  'border-spacing',
  'gap',
  'inset',
  'overflow',
  'overscroll-behavior',
  'place-content',
  'place-items',
  'place-self',
  'scroll-margin',
  'scroll-padding',
  'transition',
  '-webkit-transition',
]);

const readableFamilies = new Map(
  pairFamilies
    .filter((family) => family.read)
    .map((family) => [family.shorthand, family])
);

/**
 * Writes a shorthand as the merge of its longhands would, when that is
 * shorter. A value the family's reader does not fully understand stays.
 *
 * @param {BlockDeclarations} list
 * @param {number} position
 * @param {PairFamily} family
 * @return {void}
 */
function shortenShorthand(list, position, family) {
  const decl = list.at(position);
  const values = family.read?.(decl);
  if (!values) return;
  const text = family.emit(/** @type {string[]} */ (values));
  if (text !== null && text.length < decl.value.trim().length) {
    list.rewrite(position, decl.prop, text);
  }
}

/**
 * In-place peephole rewrite: folds identity components of a shorthand
 * declaration. Each declaration is folded on its own; the fold is cheap enough
 * that a memo per property and source was not worth keeping.
 *
 * @param {BlockDeclarations} list
 * @param {number} position
 * @param {string} [property] - the lowercased property name, when known
 * @return {void}
 */
export function foldShorthandDeclaration(
  list,
  position,
  property = asciiLowerCase(list.at(position).prop)
) {
  const family = readableFamilies.get(property);
  const decl = list.at(position);
  if (
    (!family && !foldableShorthands.has(property)) ||
    hasHack(decl.before, decl.prop, decl.value)
  )
    return;
  if (family) {
    shortenShorthand(list, position, family);
    return;
  }
  const folded = normalizeValue(property, decl.value, decl.tokens);
  if (!folded || folded.text === decl.value) return;
  list.rewrite(position, decl.prop, folded.text, folded.tokens);
}

/**
 * Folds the shorthand declarations of a container's block. A value with an
 * important comment is kept as written, so it is left as it is.
 *
 * @param {BlockDeclarations} list
 * @param {readonly number[]} chain - the positions of the block's declarations
 * @return {void}
 */
export function foldContainerDeclarations(list, chain) {
  for (const position of chain) {
    if (position !== RUN_END && !list.at(position).kept) {
      foldShorthandDeclaration(list, position);
    }
  }
}
