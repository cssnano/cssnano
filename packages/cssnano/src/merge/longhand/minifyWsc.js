import parseWidthStyleColor from './parseWsc.js';
import minifyTopBottomRightLeft from './minifyTrbl.js';
import { splitComponents } from './componentRanges.js';
import { isValidWidthStyleColor } from './validateWsc.js';
import { lineInitials } from './decl/borderData.js';
import { nonInitialText } from './decl/pairFamilyBuilders.js';

/**
 * Joins the width, style and color that name the border's components, dropping
 * each one that spells its initial value. The three components never share
 * text, so a top-right-bottom-left shorthand could not shorten them further.
 *
 * @param {string | undefined} width the width as written, or undefined when unnamed
 * @param {string | undefined} style the style as written, or undefined when unnamed
 * @param {string | undefined} color the color as written, or undefined when unnamed
 * @return {string}
 */
export function minifyComponents(width, style, color) {
  return nonInitialText([width, style, color], lineInitials);
}

/**
 * @param {string} cssPropertyValue
 * @param {readonly import('@csstools/css-tokenizer').CSSToken[]} [tokens] the tokens
 * `cssPropertyValue` spells
 */
export default (cssPropertyValue, tokens) => {
  const values = parseWidthStyleColor(cssPropertyValue, tokens);

  /* Shortening a value the browser ignores — a component specified twice, or
   * a token that is no component — would put a border on the page that the
   * stylesheet never asked for: `border: 1px 1px` is no `border: 1px`. */
  if (!values) {
    return cssPropertyValue;
  }

  /* A specification that leaves two or more components unnamed is read
   * top/right/bottom/left instead; for the single tokens that reach here
   * (`border: 1px`) that pass-through is a no-op. */
  if (!isValidWidthStyleColor(values)) {
    return minifyTopBottomRightLeft(
      splitComponents(cssPropertyValue, tokens).map((part) => part.raw)
    );
  }

  return minifyComponents(values.width, values.style, values.color);
};
