import cssnanoUtils from '#utils';
import { isCssWideKeyword, isInitialKeyword } from '../isCssWideKeyword.js';
import {
  borderAndSideShorthands,
  lineInitials,
  widthStyleColor,
} from './borderData.js';

const { asciiLowerCase, tokens } = cssnanoUtils;

/** @import {BlockDeclarations, DeclarationItem} from '../blockDeclarations.js'; */

/**
 * The declaration with `initial` spelled as the values it stands for.
 *
 * @param {DeclarationItem} declaration
 * @return {DeclarationItem}
 */
export function withInitialValues(declaration) {
  if (!isInitialKeyword(declaration.value)) return declaration;
  const prop = asciiLowerCase(declaration.prop);
  const value = borderAndSideShorthands.has(prop)
    ? lineInitials.join(' ')
    : lineInitials[
        widthStyleColor.indexOf(/** @type {string} */ (prop.split('-').at(-1)))
      ];
  return { ...declaration, value, tokens: tokens(value) };
}

/**
 * A CSS-wide keyword stops the merge, except `initial` beside other values:
 * it stands for known ones, where every target supports it.
 *
 * @param {BlockDeclarations} list
 * @param {number[]} decls
 * @param {ReadonlySet<string>} features the features every target supports
 * @return {boolean}
 */
export function canReadKeywords(list, decls, features) {
  let keywords = 0;
  for (const position of decls) {
    const { value } = list.at(position);
    if (!isCssWideKeyword(value)) continue;
    if (!isInitialKeyword(value)) return false;
    keywords++;
  }
  return (
    keywords === 0 ||
    (keywords < decls.length && features.has('keyword:initial'))
  );
}
