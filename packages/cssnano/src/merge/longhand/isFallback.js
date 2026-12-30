import {
  blocksMerge,
  supportDependenciesOf,
} from '../../run/syntaxFeatures.js';

/** @import {BlockDeclarations, DeclarationItem} from './blockDeclarations.js' */

const EMPTY_SET = new Set();

/**
 * @param {DeclarationItem} declaration
 * @return {Set<string>} every feature a browser had to support for the
 * declaration to apply: the ones its value uses, and the ones the declaration
 * it was cloned from needed
 */
function requiredSupport(declaration) {
  const own = supportDependenciesOf(declaration);
  return declaration.inheritedSupport === null
    ? own
    : own.union(declaration.inheritedSupport);
}

/**
 * A declaration the plugin cloned carries its own support requirement, which
 * values alone cannot recover. An author-written declaration has none, so its
 * presence tells that the plugin created the declaration. Values the plugin
 * invented, such as `currentcolor` standing for `border: medium none`, cannot
 * be fallbacks the author wrote.
 *
 * @param {DeclarationItem} declaration
 * @return {boolean} whether the plugin created the declaration
 */
function isDerived(declaration) {
  return declaration.inheritedSupport !== null;
}

/**
 * @param {DeclarationItem} declaration
 * @param {ReadonlySet<string>} features the features every target supports
 * @return {boolean} whether some target may drop the declaration because it
 * lacks syntax the declaration needs
 */
function needsUnmetSupport(declaration, features) {
  for (const feature of requiredSupport(declaration)) {
    if (!features.has(feature)) return true;
  }
  return false;
}

/**
 * @param {DeclarationItem} declaration
 * @param {ReadonlySet<string>} features the features every target supports
 * @return {Set<string>} the support out of `requiredSupport` that stops a
 * merge
 */
function mergeBlockingSupport(declaration, features) {
  /** @type {Set<string> | undefined} */
  let blocking;
  for (const feature of requiredSupport(declaration)) {
    if (blocksMerge(feature) && !features.has(feature)) {
      blocking ??= new Set();
      blocking.add(feature);
    }
  }
  return blocking ?? EMPTY_SET;
}

/**
 * @param {Iterable<number>} decls positions in `list`
 * @param {BlockDeclarations} list
 * @param {ReadonlySet<string>} features the features every target supports
 * @return {boolean} whether the same support stops every declaration from
 * merging, so that each target applies all of them or none
 */
function hasConsistentSupport(decls, list, features) {
  let s0;
  for (const d of decls) {
    const support = mergeBlockingSupport(list.at(d), features);
    s0 ??= support;
    if (support !== s0 && s0.symmetricDifference(support).size !== 0) {
      return false;
    }
  }
  return true;
}

/**
 * A later declaration requiring new support is assumed to enhance an earlier
 * one. Dropping the earlier changes rendering.
 *
 * @param {ReadonlySet<string>} needed the later declaration's support
 * @param {ReadonlySet<string>} available the earlier declaration's support
 * @param {ReadonlySet<string>} features the features every target supports
 * @return {boolean} whether some target may apply only the earlier declaration
 */
function needsNewSupport(needed, available, features) {
  for (const feature of needed) {
    if (!available.has(feature) && !features.has(feature)) return true;
  }
  return false;
}

/**
 * @param {DeclarationItem} earlier
 * @param {DeclarationItem} later
 * @param {ReadonlySet<string>} features the features every target supports
 * @return {boolean} whether earlier is a fallback for later
 */
function isFallback(earlier, later, features) {
  const needed = requiredSupport(later);
  // Most values need nothing, which leaves the earlier one unread.
  return (
    needed.size > 0 &&
    needsNewSupport(needed, requiredSupport(earlier), features)
  );
}

/**
 * Author-written declarations are checked against all required support;
 * plugin-created declarations only against the features that block a merge.
 *
 * @param {DeclarationItem} earlier
 * @param {DeclarationItem} later
 * @param {ReadonlySet<string>} features the features every target supports
 * @return {boolean}
 */
function strandsFallback(earlier, later, features) {
  if (!isDerived(earlier)) {
    return isFallback(earlier, later, features);
  }

  return !mergeBlockingSupport(later, features).isSubsetOf(
    mergeBlockingSupport(earlier, features)
  );
}

export {
  requiredSupport,
  mergeBlockingSupport,
  hasConsistentSupport,
  needsUnmetSupport,
  needsNewSupport,
  isFallback,
  strandsFallback,
};
