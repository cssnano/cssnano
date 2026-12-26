import cssnanoUtils from '#utils';
import { longhandsOf } from '../../../ir/propertyTable.js';
import { strandsFallback } from '../isFallback.js';
import { getLevel } from './borderData.js';

const { asciiLowerCase } = cssnanoUtils;

/** @import {DeclarationItem} from '../blockDeclarations.js'; */

/**
 * A later border shorthand of a higher level resets the earlier declaration's
 * longhands, unless it requires support the earlier does not. The caller only
 * compares declarations whose longhands overlap, and a broader shorthand
 * covers every longhand of a narrower one it overlaps. `reduceBorder` already
 * rejected substitutions and ignored values in the family, and style hacks
 * never win, so the later declaration is a valid, substitution-free shorthand.
 *
 * @param {DeclarationItem} node
 * @param {DeclarationItem} lastNode
 * @param {ReadonlySet<string>} features the features every target supports
 * @return {boolean}
 */
function isOverriddenByShorthand(node, lastNode, features) {
  return (
    /** @type {number} */ (getLevel(node.prop)) >
      /** @type {number} */ (getLevel(lastNode.prop)) &&
    !strandsFallback(node, lastNode, features)
  );
}

/** @type {import('./overriddenDeclarations.js').CrossPropertyRule} */
export const borderPrecedence = {
  overrides: isOverriddenByShorthand,
  footprint: (node) => longhandsOf(asciiLowerCase(node.prop)),
};
