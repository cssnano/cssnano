import { computedStyles, opaqueDifference } from './cascadeOracle.js';
import { processBatched } from './fuzzCrossBlock.js';

/**
 * @typedef {import('./cascadeOracle.js').Environment} Environment
 * @typedef {{css: string, branches: string[]}} CascadeCase
 */

/** @type {[string, Environment][]} */
const environments = [
  ['screen ltr', { print: false, direction: 'ltr' }],
  ['print ltr', { print: true, direction: 'ltr' }],
  ['screen rtl', { print: false, direction: 'rtl' }],
  ['print rtl', { print: true, direction: 'rtl' }],
];

/**
 * The first unknown at-rule or segment difference in any environment.
 *
 * @param {string} before
 * @param {string} after
 * @return {string | undefined}
 */
function firstOpaqueDifference(before, after) {
  for (const [environmentName, environment] of environments) {
    const difference = opaqueDifference(before, after, environment);
    if (difference) return `${environmentName}: ${difference}`;
  }
  return undefined;
}

/**
 * The first element, environment and property whose value differs, or
 * undefined if every computed style is the same.
 *
 * @param {string} before
 * @param {string} after
 * @return {string | undefined}
 */
function firstStyleDifference(before, after) {
  for (const [environmentName, environment] of environments) {
    const expected = computedStyles(before, environment);
    const actual = computedStyles(after, environment);
    for (const [element, style] of expected) {
      const other = actual.get(element) ?? {};
      for (const slot of new Set([
        ...Object.keys(style),
        ...Object.keys(other),
      ])) {
        if (style[slot] !== other[slot]) {
          return `${element} ${environmentName} ${slot}: ${style[slot]} -> ${other[slot]}`;
        }
      }
    }
  }
  return undefined;
}

/**
 * Checks one stylesheet against the properties a merge must preserve: it
 * terminates, every element keeps every computed value in every
 * environment, no rule moves across an unknown at-rule, the output does not
 * grow, and a second pass changes nothing.
 *
 * @param {string} css
 * @param {(css: string) => {css: string | undefined, terminated: boolean}} run
 * @param {(css: string) => number} [measure] the length of a stylesheet as the
 * plugin processed it
 * @return {{reason: string, input: string, output?: string, detail?: string} | undefined}
 */
export function checkCascade(css, run, measure = (text) => text.length) {
  const first = run(css);
  if (first.terminated || first.css === undefined) {
    return { reason: 'did not terminate', input: css };
  }
  const output = first.css;
  const detail = firstStyleDifference(css, output);
  if (detail) {
    return { reason: 'computed style changed', input: css, output, detail };
  }
  const opaque = firstOpaqueDifference(css, output);
  if (opaque) {
    return {
      reason: 'crossed an unknown at-rule',
      input: css,
      output,
      detail: opaque,
    };
  }
  if (measure(output) > measure(css)) {
    return { reason: 'output grew', input: css, output };
  }
  const second = run(output);
  if (second.terminated || second.css !== output) {
    return { reason: 'second pass changed the output', input: css, output };
  }
  return undefined;
}

/**
 * Lengthens every generated class name by `suffix`. The generated
 * stylesheets use the classes `a`, `b` and `c` and no other dot, so a plain
 * replacement reaches exactly the class selectors.
 *
 * @param {string} css
 * @param {string} suffix
 * @return {string}
 */
function lengthenClasses(css, suffix) {
  if (!suffix) return css;
  let text = css;
  for (const name of ['a', 'b', 'c']) {
    text = text.replaceAll(`.${name}`, `.${name}${suffix}`);
  }
  return text;
}

/**
 * Checks `cases` in child processes, a chunk at a time, and returns the
 * first failure with the index of its case.
 *
 * A `classSuffix` lengthens the class names the plugin sees, so that sharing
 * declarations between two rules rarely pays and rules join in larger
 * groups. The oracle reads the outputs with the suffix removed.
 *
 * @param {CascadeCase[]} cases
 * @param {number} [chunkSize]
 * @param {string} [classSuffix] lowercase letters that no generated name contains
 * @return {(NonNullable<ReturnType<typeof checkCascade>> & {index: number}) | undefined}
 */
export function firstCascadeFailure(cases, chunkSize = 100, classSuffix = '') {
  const lengthen = (/** @type {string} */ css) =>
    lengthenClasses(css, classSuffix);
  const shorten = (/** @type {string} */ css) =>
    classSuffix ? css.replaceAll(classSuffix, '') : css;
  const measure = (/** @type {string} */ css) => lengthen(css).length;
  for (let start = 0; start < cases.length; start += chunkSize) {
    const chunk = cases.slice(start, start + chunkSize).map((item) => item.css);
    const first = processBatched(chunk.map(lengthen));
    const outputs = [...first.values()].flatMap(({ css }) =>
      css ? [css] : []
    );
    const second = processBatched(outputs);
    const run = (/** @type {string} */ css) => {
      const result = first.get(lengthen(css)) ??
        second.get(lengthen(css)) ?? { css: undefined, terminated: true };
      return result.css === undefined
        ? result
        : { ...result, css: shorten(result.css) };
    };
    for (const [offset, css] of chunk.entries()) {
      const failure = checkCascade(css, run, measure);
      if (failure) return { ...failure, index: start + offset };
    }
  }
  return undefined;
}
