import { random } from '../../../../../../util/fuzzRng.js';
import { generateDeclaration, rollbackValues } from './fuzzCascade.js';
import { checkCascade } from './fuzzCascadeCheck.js';
import { processBatched } from './fuzzCrossBlock.js';

/** @import {CascadeCase} from './fuzzCascadeCheck.js' */

// The default export of the package runs preset-default.
const presetUrl = new URL('../../../../src/index.js', import.meta.url);

const selectors = ['.a', '.a', '.b', '.a.b', 'div.c'];
// Few properties, so that a rollback often meets what it rolls back to.
/** @type {[string, string[]][]} */
const properties = [
  ['color', ['red', 'tan']],
  ['color', ['red', 'tan']],
  ['top', ['1px', '2px']],
  ['margin', ['1px', '2px']],
  ['margin-top', ['1px', '2px']],
  ['background', ['red', 'tan']],
  ['background-color', ['red', 'tan']],
  ['--v', ['red', 'tan']],
];
// The nodes that end a run of declarations, each of which some transform of
// the preset removes, but for the unknown statement, and a comment, which ends
// no run.
const runSeparators = [
  ['.b{}', 'empty-rule'],
  ['@media print{}', 'empty-media'],
  ['@foo;', 'unknown-statement'],
  ['@charset "x";', 'charset'],
  ['@keyframes k{to{top:0}}', 'keyframes'],
  ['@counter-style k{system:cyclic}', 'counter-style'],
  ['/*c*/', 'comment'],
];
// Later rules of the same names, which override the nested ones.
const overrides =
  '@keyframes k{to{top:1px}}@counter-style k{system:fixed;symbols:a}';
const branchesToCover = [
  ...runSeparators.map(([, branch]) => branch),
  'fragment',
  'media-block',
  'nested-block',
  'override',
  'plain-block',
  'repeated-body',
  'revert-rule',
  'runs',
  'scope',
];

/**
 * One to three declarations, often those of an earlier body, so that rules and
 * blocks repeat.
 *
 * @param {ReturnType<typeof random>} rng
 * @param {string[]} earlier
 * @param {Set<string>} branches
 * @return {string}
 */
function generateBody(rng, earlier, branches) {
  if (earlier.length > 0 && rng.chance(0.4)) {
    branches.add('repeated-body');
    return rng.pick(earlier);
  }
  const body = Array.from({ length: 1 + rng.int(3) }, () => {
    if (!rng.chance(0.3)) {
      return generateDeclaration(rng, branches, properties, false);
    }
    branches.add('revert-rule');
    return `${rng.pick(properties)[0]}:${rng.pick(rollbackValues)}`;
  }).join(';');
  earlier.push(body);
  return body;
}

/**
 * The text of a block whose nested nodes split its declarations into several
 * runs.
 *
 * @param {ReturnType<typeof random>} rng
 * @param {string[]} earlier
 * @param {Set<string>} branches
 * @return {string}
 */
function generateRuns(rng, earlier, branches) {
  branches.add('runs');
  let text = generateBody(rng, earlier, branches);
  for (let runs = 1 + rng.int(3); runs > 0; runs--) {
    let separator;
    if (rng.chance(0.3)) {
      branches.add('media-block');
      separator = `@media print{${generateBody(rng, earlier, branches)}}`;
    } else {
      const [node, branch] = rng.pick(runSeparators);
      branches.add(branch);
      separator = node;
    }
    text += `;${separator}${generateBody(rng, earlier, branches)}`;
  }
  return text;
}

/** @typedef {CascadeCase & {fragment?: boolean}} RunCase */

/**
 * Stylesheets whose rules, nested blocks and `@scope` blocks hold several runs
 * of declarations with `revert-rule` among them, and fragments that hold the
 * runs with no rule around them. They are a corpus of their own, so that the
 * cascade corpus stays the same.
 *
 * @param {number} seed
 * @param {number} count
 * @return {RunCase[]}
 */
export function generateRunCases(seed, count) {
  const rng = random(seed);
  return Array.from({ length: count }, () => {
    /** @type {Set<string>} */
    const branches = new Set();
    /** @type {string[]} */
    const earlier = [];
    if (rng.chance(0.15)) {
      branches.add('fragment');
      const css = generateRuns(rng, earlier, branches);
      return { css, branches: [...branches].toSorted(), fragment: true };
    }
    let css = '';
    for (let rules = 2 + rng.int(4); rules > 0; rules--) {
      if (rng.chance(0.25)) {
        branches.add('scope');
        css += `@scope (${rng.pick(selectors)}){${generateRuns(rng, earlier, branches)}}`;
        continue;
      }
      let body;
      if (rng.chance(0.2)) {
        branches.add('nested-block');
        body = `@media print{${generateRuns(rng, earlier, branches)}}`;
      } else if (rng.chance(0.5)) {
        body = generateRuns(rng, earlier, branches);
      } else {
        branches.add('plain-block');
        body = generateBody(rng, earlier, branches);
      }
      css += `${rng.pick(selectors)}{${body}}`;
    }
    if (rng.chance(0.7)) {
      branches.add('override');
      css += overrides;
    }
    return { css, branches: [...branches].toSorted() };
  });
}

/**
 * Throws unless every kind of run separator and block occurs in `cases`.
 *
 * @param {CascadeCase[]} cases
 * @return {void}
 */
export function assertRunCoverage(cases) {
  const seen = new Set(cases.flatMap((item) => item.branches));
  for (const branch of branchesToCover) {
    if (!seen.has(branch)) throw new Error(`missing branch: ${branch}`);
  }
}

/**
 * A fragment inside a rule, since the oracle reads styles only from rules.
 *
 * @param {string} css
 * @return {string}
 */
export function asRule(css) {
  return `.a{${css}}`;
}

/**
 * Runs the default preset on `cases` in child processes, since transforms
 * besides the merge remove the nodes between two runs. Returns the first case
 * whose computed styles change or whose output grows. A second pass may still
 * shorten the output, since some nodes leave after the merge.
 *
 * @param {RunCase[]} cases
 * @param {number} [chunkSize]
 * @return {(NonNullable<ReturnType<typeof checkCascade>> & {index: number}) | undefined}
 */
export function firstRunFailure(cases, chunkSize = 100) {
  for (let start = 0; start < cases.length; start += chunkSize) {
    const chunk = cases.slice(start, start + chunkSize).map((item) => item.css);
    const results = processBatched(chunk, { pluginUrl: presetUrl });
    for (const [offset, css] of chunk.entries()) {
      let result = results.get(css) ?? { css: undefined, terminated: true };
      let input = css;
      if (cases[start + offset].fragment) {
        input = asRule(css);
        if (result.css !== undefined) {
          result = { ...result, css: asRule(result.css) };
        }
      }
      const failure = checkCascade(input, () => result);
      if (failure) return { ...failure, index: start + offset };
    }
  }
  return undefined;
}
