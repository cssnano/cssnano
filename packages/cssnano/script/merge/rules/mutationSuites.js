import postcss from 'postcss';
import preset from '../../../src/presets/default.js';
const mergeRules = onlyTransform(['mergeRules']);
import {
  generateFamilyCases,
  generateResetCases,
  mergeOracleDifference,
} from './lib/mergeOracle.js';
import { checkCascade, generateCascadeCases } from './lib/fuzzCascade.js';
import { asRule, generateRunCases } from './lib/fuzzRuns.js';
import { onlyTransform } from '../../../test/merge/onlyTransform.js';
// Turns the consistency checks on for the process, so a stale record or key
// throws at the next read instead of quietly producing the same output.
import '../enableChecks.js';
import { testTargets } from '../../../../../util/testHelpers.js';

/**
 * @param {string} input
 * @return {string}
 */
function runPreset(input) {
  return postcss(preset({ browserslist: { query: testTargets } })).process(
    input,
    { from: undefined }
  ).css;
}

/**
 * The merge fuzzers as suites for
 * `util/mutation-testing/mutation-runner.js --check oracle`. `check` must read only
 * the input and the output, so that an output equal to the unmutated one
 * passes unseen; anything that runs the code again belongs in `checkRun`.
 */
// Cases that the fuzzer reaches only by chance, so they are always checked.
// The family and reset cases are the ones that killed the base's mutants of
// a rule join and a move past a block, which the regenerated corpora lost.
const focusedCascadeCases = [
  '.a{color:red!important}.b{color:blue!important}.a{color:red!important}',
];

const focusedFamilyCases = [
  '@layer l1{.b.c{overscroll-behavior-x:none;border-inline-start-color:red;border-inline:solid}}@layer l2{#i{border-inline-start-color:red;border-inline:solid}}@layer l2{div::before,.b{border-inline-start-color:red;border-inline:solid}}@layer l2{.c{overscroll-behavior:contain auto;rule:none}}p{flex-wrap:wrap-reverse;border-top-color:currentcolor;text-decoration-line:overline!important}',
];

const focusedResetCases = [
  '@media print{p.a{border-block-start-style:solid;grid-row-end:a}}p{border-inline-start-color:red;column-rule-style:dotted}.a.b{border-inline-width:1px 2px;overscroll-behavior-y:none!important;outline-color:currentcolor}@media print{.c#i{justify-items:left;justify-self:auto}}p.a,.c#i{all:initial}div p.b{border-block-end-style:dotted;border-block-start-style:solid;grid-row-end:a}@media print{#i,.a.b{border-block-start-style:solid}}.c{justify-items:left;justify-self:auto}',
];

/** @type {Set<string>} the generated inputs that no rule encloses */
const fragments = new Set();

/**
 * Computed styles and output growth. Serving `output` for every pass leaves
 * out the second-pass check.
 *
 * @param {string} input
 * @param {string} output
 * @return {string | undefined}
 */
function checkCascadeOutput(input, output) {
  const failure = checkCascade(input, () => ({
    css: output,
    terminated: false,
  }));
  return failure && `${failure.reason} ${failure.detail ?? ''}`.trim();
}

export const suites = [
  {
    name: 'family',
    /**
     * @param {number} seed
     * @param {number} count
     * @return {string[]}
     */
    generate: (seed, count) => [
      ...focusedFamilyCases,
      ...generateFamilyCases(seed, count).map(({ css }) => css),
    ],
    run: runPreset,
    check: mergeOracleDifference,
  },
  {
    name: 'reset',
    /**
     * @param {number} seed
     * @param {number} count
     * @return {string[]}
     */
    generate: (seed, count) => [
      ...focusedResetCases,
      ...generateResetCases(seed, count).map(({ css }) => css),
    ],
    run: runPreset,
    check: mergeOracleDifference,
  },
  {
    name: 'runs',
    /**
     * @param {number} seed
     * @param {number} count
     * @return {string[]}
     */
    generate: (seed, count) =>
      generateRunCases(seed, count).map(({ css, fragment }) => {
        if (fragment) fragments.add(css);
        return css;
      }),
    run: runPreset,
    /**
     * @param {string} input
     * @param {string} output
     * @return {string | undefined}
     */
    check: (input, output) =>
      fragments.has(input)
        ? checkCascadeOutput(asRule(input), asRule(output))
        : checkCascadeOutput(input, output),
  },
  {
    name: 'cascade',
    /**
     * @param {number} seed
     * @param {number} count
     * @return {string[]}
     */
    generate: (seed, count) => [
      ...focusedCascadeCases,
      ...generateCascadeCases(seed, count).map(({ css }) => css),
    ],
    /**
     * @param {string} input
     * @return {string}
     */
    run: (input) =>
      postcss([mergeRules]).process(input, { from: undefined }).css,
    check: checkCascadeOutput,
    /**
     * @param {string} input
     * @param {string} output
     * @param {(css: string) => string | null} run
     * @return {string | undefined}
     */
    checkRun: (input, output, run) =>
      run(output) === output ? undefined : 'second pass changed the output',
  },
];
