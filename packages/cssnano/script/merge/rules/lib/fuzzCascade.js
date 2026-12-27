import { random } from '../../../../../../util/fuzzRng.js';

/**
 * @typedef {import('./cascadeOracle.js').Environment} Environment
 * @typedef {{css: string, branches: string[]}} CascadeCase
 */

const lengths = ['0', '1px'];
const colors = ['red', 'blue'];
// Weighted by repetition: the properties that relate to others come often.
/** @type {[string, string[]][]} */
const generatedProperties = [
  ['color', colors],
  ['color', colors],
  ['top', lengths],
  ['margin', lengths],
  ['margin-top', lengths],
  ['margin-left', lengths],
  ['margin-block-start', lengths],
  ['margin-inline', lengths],
  ['margin-inline-start', lengths],
  ['background', colors],
  ['background-color', colors],
  ['direction', ['ltr', 'rtl']],
  ['--v', colors],
];
// Near misses: names that differ from a generated name only in case, which
// matters for custom properties alone, and a reset of everything.
/** @type {[string, string[], string][]} */
const rareProperties = [
  ['COLOR', colors, 'property-case'],
  ['--V', colors, 'custom-case'],
  ['all', ['unset', 'initial'], 'all'],
];
// `revert-rule`, which reads the cascade, so where its rule ends matters.
export const rollbackValues = ['revert-rule', 'var(--u,revert-rule)'];
// Nested nodes, which split a rule's declarations into runs of their own.
const runSeparators = ['.b{}', '@media print{}', '@media print{top:0}'];
const selectors = [
  '.a',
  '.b',
  '.c',
  '.a.b',
  '.b.c',
  '#i',
  '.c#i',
  'div',
  'span',
  'span.a',
  'div.c',
  'p',
  'p.a',
  'div::before',
  'span::before',
  'div span',
  'div p.b',
];
// Transparent statements and blocks, which write no element style, so a merge
// may move past them: `@layer` statements and `@font-face`. The unknown
// at-rules that follow are barriers: a merge keeps them on the same side of
// the rules they separate.
const separators = [
  ['@layer l2,l1;', 'layer-statement'],
  ['@layer l1;', 'layer-statement'],
  ['@layer l1.l2;', 'dotted-layer'],
  ['@layer l1;@layer l2;', 'transparent-pair'],
  ['@font-face{font-family:x}', 'font-face'],
  ['@font-face{font-family:x}@font-face{font-family:y}', 'transparent-pair'],
  ['@-webkit-keyframes k{from{color:red}to{color:blue}}', 'prefixed-spelling'],
  [
    '@keyframes k{to{color:red}}@-webkit-keyframes k{to{color:blue}}',
    'prefixed-pair',
  ],
  ['@-ms-viewport{width:device-width}', 'prefixed-spelling'],
  ['@viewport{width:1px}', 'prefixed-spelling'],
  ['@custom-media --x (min-width:1px);', 'unknown-statement'],
  ['@foo;', 'unknown-statement'],
  ['@foo{}', 'unknown-empty'],
  ['@foo{/*c*/}', 'unknown-empty'],
  ['@foo{color:red}', 'unknown-declarations'],
];
const wrappers = [
  ['@media print', 'media'],
  ['@supports (color:red)', 'supports'],
  ['@layer l1', 'layer-block'],
  ['@layer l2', 'layer-block'],
  ['@layer l1.l2', 'dotted-layer'],
  ['@layer', 'anonymous-layer'],
  ['@foo', 'unknown-holding-rules'],
];
const branchesToCover = [
  'repeated-block',
  'superset-block',
  'subset-block',
  'selector-list',
  'compound',
  'id',
  'type',
  'pseudo-element',
  'descendant',
  'important',
  'important-case',
  'invalid-value',
  'shorthand',
  'logical',
  'direction',
  'all',
  'property-case',
  'custom-case',
  'media',
  'supports',
  'layer-block',
  'layer-statement',
  'font-face',
  'dotted-layer',
  'anonymous-layer',
  'nested-wrapper',
  'transparent-pair',
  'prefixed-spelling',
  'prefixed-pair',
  'unknown-statement',
  'unknown-empty',
  'unknown-declarations',
  'unknown-holding-rules',
  'important-across-blocks',
  'revert-rule',
  'declaration-runs',
];

/**
 * @param {ReturnType<typeof random>} rng
 * @param {Set<string>} branches
 * @param {[string, string[]][]} properties
 * @param {boolean} rare whether near-miss names and `revert-rule` may replace
 * the pick
 * @return {string}
 */
export function generateDeclaration(rng, branches, properties, rare) {
  let [prop, pool] = rng.pick(properties);
  if (rare && rng.chance(0.06)) {
    const [rareProp, rarePool, branch] = rng.pick(rareProperties);
    [prop, pool] = [rareProp, rarePool];
    branches.add(branch);
  }
  if (prop === 'direction') branches.add('direction');
  if (prop.includes('inline') || prop.includes('block'))
    branches.add('logical');
  if (prop === 'margin' || prop === 'background') branches.add('shorthand');
  // A value from another property's grammar makes the declaration invalid;
  // a value-agnostic merge must still keep it in place.
  let value = rng.pick(pool);
  if (rng.chance(0.05)) {
    value = rng.pick([...lengths, ...colors]);
    branches.add('invalid-value');
  }
  if (rare && rng.chance(0.08)) {
    value = rng.pick(rollbackValues);
    branches.add('revert-rule');
  }
  let important = '';
  if (rng.chance(0.1)) {
    important = rng.chance(0.2) ? '!IMPORTANT' : '!important';
    branches.add(important === '!important' ? 'important' : 'important-case');
  }
  return `${prop}:${value}${important}`;
}

/**
 * A declaration list that often repeats an earlier one, whole, with one more
 * declaration, or with one fewer: the shapes that rules can share.
 *
 * @param {ReturnType<typeof random>} rng
 * @param {string[][]} earlier
 * @param {Set<string>} branches
 * @param {[string, string[]][]} properties
 * @param {boolean} rare
 * @return {string[]}
 */
function generateBody(rng, earlier, branches, properties, rare) {
  if (earlier.length > 0 && rng.chance(0.45)) {
    const base = rng.pick(earlier);
    const variant = rng.int(4);
    if (variant === 0) {
      const at = rng.int(base.length + 1);
      branches.add('superset-block');
      return base.toSpliced(
        at,
        0,
        generateDeclaration(rng, branches, properties, rare)
      );
    }
    if (variant === 1 && base.length > 1) {
      branches.add('subset-block');
      return base.toSpliced(rng.int(base.length), 1);
    }
    branches.add('repeated-block');
    return base;
  }
  return Array.from({ length: 1 + rng.int(3) }, () =>
    generateDeclaration(rng, branches, properties, rare)
  );
}

/**
 * @param {ReturnType<typeof random>} rng
 * @param {Set<string>} branches
 * @return {string}
 */
function generateSelectorList(rng, branches) {
  const list = [
    ...new Set(
      Array.from({ length: rng.chance(0.25) ? 2 : 1 }, () =>
        rng.pick(selectors)
      )
    ),
  ];
  if (list.length > 1) branches.add('selector-list');
  for (const selector of list) {
    if (selector.includes('#')) branches.add('id');
    if (/^[a-z]/v.test(selector)) branches.add('type');
    if (/.[.#]/v.test(selector)) branches.add('compound');
    if (selector.includes('::')) branches.add('pseudo-element');
    if (selector.includes(' ')) branches.add('descendant');
  }
  return list.join(',');
}

/**
 * The text of a rule's block, where a nested node may split the declarations
 * into two runs.
 *
 * @param {ReturnType<typeof random>} rng
 * @param {string[]} body
 * @param {Set<string>} branches
 * @param {boolean} rare
 * @return {string}
 */
function blockText(rng, body, branches, rare) {
  if (!rare || body.length < 2 || !rng.chance(0.08)) return body.join(';');
  branches.add('declaration-runs');
  const at = 1 + rng.int(body.length - 1);
  return `${body.slice(0, at).join(';')};${rng.pick(runSeparators)}${body.slice(at).join(';')}`;
}

/**
 * Stylesheets of rules whose selectors match overlapping sets of elements at
 * different specificities and whose declarations repeat, relate as shorthand
 * and longhand or logical and physical, or conflict, inside conditional
 * rules and cascade layers, with each case's grammar branches.
 *
 * @param {number} seed
 * @param {number} count
 * @param {{properties?: [string, string[]][], rare?: boolean}} [options]
 *   `properties` replaces the cascade pool; `rare: false` drops the
 *   near-miss names, `revert-rule` and the run separators, which no family
 *   oracle models.
 * @return {CascadeCase[]}
 */
export function generateCascadeCases(seed, count, options = {}) {
  const { properties = generatedProperties, rare = true } = options;
  const rng = random(seed);
  return Array.from({ length: count }, () => {
    /** @type {Set<string>} */
    const branches = new Set();
    /** @type {string[][]} */
    const bodies = [];
    let css = '';
    // Joining a block across a conflicting rule needs two blocks of one
    // at-rule, so a wrapper is often the previous one.
    let previousWrapper;
    for (let rules = 3 + rng.int(8); rules > 0; rules--) {
      if (rng.chance(0.08)) {
        const [separator, branch] = rng.pick(separators);
        css += separator;
        branches.add(branch);
      }
      const body = generateBody(rng, bodies, branches, properties, rare);
      bodies.push(body);
      const rule = `${generateSelectorList(rng, branches)}{${blockText(rng, body, branches, rare)}}`;
      if (rng.chance(0.25)) {
        const [wrapper, branch] =
          previousWrapper && rng.chance(0.5)
            ? previousWrapper
            : rng.pick(wrappers);
        previousWrapper = [wrapper, branch];
        let text = `${wrapper}{${rule}}`;
        branches.add(branch);
        // A wrapper inside another: layer in layer, layer in `@media`, and so on.
        if (rng.chance(0.3)) {
          const [outer, outerBranch] = rng.pick(wrappers);
          text = `${outer}{${text}}`;
          branches.add(outerBranch);
          branches.add('nested-wrapper');
        }
        if (body.some((declaration) => declaration.includes('!'))) {
          branches.add('important-across-blocks');
        }
        css += text;
      } else {
        css += rule;
      }
    }
    return { css, branches: [...branches].toSorted() };
  });
}

/**
 * Throws unless every grammar branch occurs and nearly every case differs.
 *
 * @param {CascadeCase[]} cases
 * @return {void}
 */
export function assertCascadeCoverage(cases) {
  const seen = new Set(cases.flatMap((item) => item.branches));
  for (const branch of branchesToCover) {
    if (!seen.has(branch)) throw new Error(`missing branch: ${branch}`);
  }
  const distinct = new Set(cases.map((item) => item.css)).size;
  if (distinct < cases.length * 0.95) {
    throw new Error(`missing diversity: ${distinct} of ${cases.length}`);
  }
}

export { checkCascade, firstCascadeFailure } from './fuzzCascadeCheck.js';
