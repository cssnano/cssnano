import {
  createReducer,
  hasPotentialMathFunction,
} from 'postcss-calc/reduce-tokens';
import cssnanoUtils from '#utils';

const { asciiLowerCase } = cssnanoUtils;

/** @import {PostCssCalcOptions} from 'postcss-calc' */
/** @import {ReduceCalcOptions} from 'postcss-calc/reduce-tokens' */
/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {Reducer, StageEntry, Stage} from '../../run/host.js' */

/**
 * The reducer options for a stage. A selector cannot contain calc(), so its
 * results are unwrapped, except next to a sign, where the space needed could
 * make an invalid selector valid. Warnings go to the buffer that is reduced.
 *
 * @param {PostCssCalcOptions} options
 * @param {boolean} selector
 * @returns {ReduceCalcOptions}
 */
function reduceOptions(options, selector) {
  return {
    precision: options.precision,
    warnWhenCannotResolve: options.warnWhenCannotResolve,
    onParseError: options.onParseError,
    unwrapSingleValue: selector || options.unwrapSingleValue,
  };
}

/**
 * A reducer of the calc() functions in the tokens of a buffer, for a selector
 * or a prelude. A buffer without a `(` after its last edit has none, so it is
 * left as it is.
 *
 * @param {PostCssCalcOptions} options
 * @param {boolean} selector
 * @returns {Reducer}
 */
function reduceCalcTokens(options, selector) {
  const reduce = createReducer(reduceOptions(options, selector));
  return (buffer) => {
    // After an edit, reduceTokens finds the math functions in the tokens.
    if (!buffer.isEdited() && !hasPotentialMathFunction(buffer.text())) return;
    buffer.replaceRanges(
      reduce(/** @type {CSSToken[]} */ (buffer.tokens()), buffer)
    );
  };
}

/**
 * The stage for one run. Its value reducer joins the walk of the other value
 * stages, and its prelude and selector reducers join the walk of the preludes
 * and selectors. A media query and a container query are reduced; a feature
 * query such as `@supports` is left alone, since a reduced `abs()` can pass a
 * test that the original fails.
 *
 * @param {PostCssCalcOptions} options
 * @returns {Stage}
 */
function calcStage(options) {
  const query = { buffer: reduceCalcTokens(options, false) };
  const value = reduceCalcTokens(options, false);
  return {
    forAtRule: options.mediaQueries
      ? (name) => {
          switch (asciiLowerCase(name)) {
            case 'media':
            case 'container':
              return query;
            default:
              return null;
          }
        }
      : undefined,
    selector: options.selectors ? reduceCalcTokens(options, true) : undefined,
    forProperty: () => value,
  };
}

/** @satisfies {StageEntry} */
const calc = {
  create: (/** @type {PostCssCalcOptions} */ options) => calcStage(options),
};

export { calc as default };
