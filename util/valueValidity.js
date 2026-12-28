// The validity gate for value stages: a stage must never turn a declaration
// that a browser ignores into one it accepts, or the reverse, because that
// changes rendering.
//
//   CHROMIUM_PATH=/usr/bin/chromium-browser node util/valueValidity.js
//
// Runs each value stage alone over the framework corpus, then asks Chromium
// whether `CSS.supports(property, value)` holds before and after each change.
// `--wpt=<dir>` adds the values of the parsing tests in a web-platform-tests
// checkout, which it reads as text and never runs.
import { globSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import postcss from 'postcss';
import { launchChromium } from './chromium.js';
import { syntheticCorpus } from './valueValidityCorpus.js';
import {
  oneStagePlugin,
  presetEntryPlugin,
  withTargets,
} from './testHelpers.js';
import { defaultTargetsQuery } from '../packages/cssnano/src/utils/browserTargets.js';

/**
 * @typedef {object} ValueChange
 * @property {string} prop
 * @property {string} before
 * @property {string} after
 */

/**
 * @param {import('postcss').Root} root
 * @return {import('postcss').Declaration[]}
 */
function declarationsOf(root) {
  /** @type {import('postcss').Declaration[]} */
  const declarations = [];
  root.walkDecls((declaration) => {
    declarations.push(declaration);
  });
  return declarations;
}

/**
 * The declarations whose value a plugin changes. The plugin must keep the
 * declarations it does not remove, so both walks line up.
 *
 * @param {string} css
 * @param {import('postcss').AcceptedPlugin} plugin
 * @return {Promise<ValueChange[]>}
 */
export async function changedValues(css, plugin) {
  const before = declarationsOf(postcss.parse(css)).map(
    (declaration) => declaration.value
  );
  const { root } = await postcss([plugin]).process(css, { from: undefined });
  /** @type {ValueChange[]} */
  const changes = [];
  for (const [index, declaration] of declarationsOf(root).entries()) {
    if (declaration.value !== before[index]) {
      changes.push({
        prop: declaration.prop,
        before: before[index],
        after: declaration.value,
      });
    }
  }
  return changes;
}

/**
 * @param {readonly ValueChange[]} changes
 * @param {(prop: string, value: string) => boolean} supports
 * @return {ValueChange[]} the changes that made an ignored declaration valid
 */
export function invalidBecameValid(changes, supports) {
  return changes.filter(
    ({ prop, before, after }) =>
      !supports(prop, before) && supports(prop, after)
  );
}

/**
 * @param {readonly ValueChange[]} changes
 * @param {(prop: string, value: string) => boolean} supports
 * @return {ValueChange[]} the changes that made a valid declaration ignored
 */
export function validBecameInvalid(changes, supports) {
  return changes.filter(
    ({ prop, before, after }) =>
      supports(prop, before) && !supports(prop, after)
  );
}

// A call with literal strings: `test_valid_value("property", "value"`. Strings
// with escapes or interpolation are left out.
const literal = String.raw`"[^"\\\n]*"|'[^'\\\n]*'|\x60[^\x60\\$]*\x60`;
const wptCall = new RegExp(
  String.raw`\btest_(?:in)?valid_value\(\s*(${literal})\s*,\s*(${literal})`,
  'gv'
);

/**
 * @param {string} prop
 * @param {string} value
 * @return {boolean} whether `a{prop:value}` reads back as that one declaration
 */
function isOneDeclaration(prop, value) {
  try {
    const rule = /** @type {import('postcss').Rule} */ (
      postcss.parse(`a{${prop}:${value}}`).first
    );
    const [declaration, ...rest] =
      /** @type {import('postcss').Declaration[]} */ (rule.nodes);
    return (
      rest.length === 0 &&
      declaration.prop === prop &&
      declaration.value === value &&
      !declaration.important
    );
  } catch {
    return false;
  }
}

/**
 * @param {string} html a web-platform-tests parsing test
 * @return {string[]} a stylesheet for each value the test names
 */
export function wptDeclarations(html) {
  return [...html.matchAll(wptCall)].flatMap(([, property, quoted]) => {
    const prop = property.slice(1, -1);
    const value = quoted.slice(1, -1).trim();
    return value && isOneDeclaration(prop, value)
      ? [`a{${prop}:${value}}`]
      : [];
  });
}

/**
 * Each value has a stylesheet of its own, since one negative `z-index` would
 * stop postcss-zindex from rebasing any other.
 *
 * @param {string} directory a web-platform-tests checkout
 * @return {string[]}
 */
function wptCorpus(directory) {
  const files = globSync('css/**/parsing/*.html', { cwd: directory });
  const corpus = new Set(
    files
      .toSorted()
      .flatMap((file) =>
        wptDeclarations(readFileSync(join(directory, file), 'utf8'))
      )
  );
  if (corpus.size === 0) {
    throw new Error(`No parsing tests under ${directory}/css`);
  }
  console.log(`${corpus.size} values from ${files.length} WPT files`);
  return [...corpus];
}

// The repository's own browserslist config targets IE 11, which switches off
// the stages that need modern browsers, so the gate pins its targets.
const modernTargets = withTargets(defaultTargetsQuery);

/**
 * Stages that a plugin exports under a name, since its default export is not a
 * value stage: normalizeWhitespace's default export is the plugin for raws.
 */
const namedStages = { 'postcss-normalize-whitespace': 'valueEntry' };

/**
 * @param {string} stage the plugin directory name of a value stage
 * @param {string} stageDir
 * @return {Promise<import('postcss').AcceptedPlugin>}
 */
async function stagePlugin(stage, stageDir) {
  // postcss-zindex is no value stage, so it runs through its preset entry.
  if (stage === 'postcss-zindex') {
    return presetEntryPlugin('zindex')(modernTargets);
  }
  const module = await import(join(stageDir, stage, 'index.js'));
  return oneStagePlugin(module[namedStages[stage] ?? 'default'])(modernTargets);
}

/**
 * @param {string} stage
 * @param {string[]} corpus stylesheets
 * @param {string} stageDir
 * @param {{evaluate: (expression: string) => Promise<any>}} browser
 * @return {Promise<{checked: number, bad: ValueChange[]}>}
 */
async function checkStage(stage, corpus, stageDir, browser) {
  const plugin = await stagePlugin(stage, stageDir);
  /** @type {Map<string, ValueChange>} */
  const unique = new Map();
  for (const css of [...corpus, syntheticCorpus[stage] ?? '']) {
    for (const change of await changedValues(css, plugin)) {
      unique.set(JSON.stringify(change), change);
    }
  }
  const changes = [...unique.values()];
  const verdicts = await browser.evaluate(
    `(${(/** @type {ValueChange[]} */ list) =>
      list.map(({ prop, before, after }) => [
        CSS.supports(prop, before),
        CSS.supports(prop, after),
      ])})(${JSON.stringify(changes)})`
  );
  const supported = new Map(
    changes.flatMap((change, index) => [
      [`${change.prop}\0${change.before}`, verdicts[index][0]],
      [`${change.prop}\0${change.after}`, verdicts[index][1]],
    ])
  );
  const supports = (/** @type {string} */ prop, /** @type {string} */ value) =>
    supported.get(`${prop}\0${value}`);
  const bad = [
    ...invalidBecameValid(changes, supports),
    ...validBecameInvalid(changes, supports),
  ];
  return { checked: changes.length, bad };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const executablePath = process.env.CHROMIUM_PATH;
  if (!executablePath) {
    console.error('Set CHROMIUM_PATH to a Chromium or Chrome executable.');
    process.exit(2);
  }
  const { values: options } = parseArgs({
    options: { wpt: { type: 'string' } },
  });
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const stageDir = join(root, 'packages', 'cssnano', 'src', 'plugins');
  const stages = [
    'postcss-normalize-whitespace',
    'postcss-minify-gradients',
    'postcss-reduce-initial',
    'postcss-normalize-display-values',
    'postcss-normalize-repeat-style',
    'postcss-normalize-positions',
    'postcss-reduce-transforms',
    'postcss-colormin',
    'postcss-normalize-timing-functions',
    'postcss-calc',
    'postcss-convert-values',
    'postcss-ordered-values',
    'postcss-normalize-unicode',
    'postcss-minify-font-values',
    'postcss-normalize-string',
    'postcss-normalize-url',
    'postcss-zindex',
  ];
  const frameworks = join(root, 'frameworks');
  const corpus = [
    ...readdirSync(frameworks)
      .toSorted()
      .map((file) => readFileSync(join(frameworks, file), 'utf8')),
    ...(options.wpt ? wptCorpus(options.wpt) : []),
  ];
  const browser = await launchChromium(executablePath);
  let failures = 0;
  try {
    for (const stage of stages) {
      const { checked, bad } = await checkStage(
        stage,
        corpus,
        stageDir,
        browser
      );
      for (const change of bad) {
        console.error(`${stage}: ${JSON.stringify(change)}`);
      }
      failures += bad.length;
      console.log(`${stage}: ${checked} changed values checked`);
    }
  } finally {
    await browser.close();
  }
  process.exit(failures === 0 ? 0 : 1);
}
