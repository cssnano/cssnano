// Random values, mostly invalid ones, through the default preset, checked
// against Chromium in standards and quirks mode: the computed values must not
// change, and a rule that declares nothing must stay so.
//
//   CHROMIUM_PATH=/usr/bin/chromium-browser node \
//     packages/cssnano/script/merge/rules/valueDiff.js --count=90000
import css from '@webref/css';
import { launchChromium } from '../../../../../util/chromium.js';
import {
  FAILURE_EXIT_CODE,
  parseFuzzArgs,
} from '../../../../../util/fuzzRunner.js';
import { random } from '../../../../../util/fuzzRng.js';
import { grammarsByName } from '../../../../../util/webref/webref.js';
import { keywordsOfSyntaxes } from '../../../../../util/webref/webrefWalk.js';
import { processBatched } from './lib/fuzzCrossBlock.js';

const presetUrl = new URL('../../../src/index.js', import.meta.url);

// Empty values, comments, stray separators, signs and escapes.
const tokens = [
  '',
  '/**/',
  ',',
  '/',
  '0',
  '0px',
  '0%',
  '1px',
  '2em',
  '10%',
  '1.0',
  '-0',
  '+1px',
  '1e1',
  '0s',
  '0deg',
  'red',
  '#000',
  '001122',
  '"a"',
  'a',
  '\\31 ',
  '\\61 ',
  'initial',
  'inherit',
  'var(--x)',
  'calc(0px)',
  'translate(0%,0px)',
  'linear-gradient(red 0%,blue 100%)',
  'rect(0%,0%,0%,0%)',
  'translate3d(0%,0px,0%)',
  'translate3d(0%,0%,0px)',
  'scale(0%)',
  'brightness(0%)',
  'circle(0% at 0% 0px)',
  'ellipse(0% 1px at 0% 0%)',
  'polygon(0% 0px,100% 0%,0% 9px)',
  'polygon(round 0%,0% 0%,9px 9px)',
  'radial-gradient(circle at 0% 0%,red,blue 0%)',
  'radial-gradient(circle 0%,red,blue)',
  'repeat(2,0px 1fr)',
  'repeat(0px,1fr)',
];

/**
 * @param {number} seed
 * @param {number} count
 * @return {Promise<string[]>} one rule per case: a declaration of any
 *   property, or several of one shorthand family
 */
export async function generateCases(seed, count) {
  const webref = await css.listAll();
  const grammars = grammarsByName(webref);
  const properties = webref.properties.filter(
    ({ name, syntax }) =>
      syntax &&
      !name.startsWith('-') &&
      name !== 'all' &&
      // Chromium accepts an empty value for this draft shorthand, which no
      // grammar allows.
      name !== 'timeline-trigger'
  );
  const vocabularies = new Map(
    properties.map(({ name, syntax }) => [
      name,
      keywordsOfSyntaxes(grammars, [syntax]),
    ])
  );
  const families = properties.flatMap(({ name, longhands }) => {
    const members = (longhands ?? []).filter((item) => vocabularies.has(item));
    return members.length > 0 ? [[name, ...members]] : [];
  });
  const rng = random(seed);

  /** @param {string} property */
  const declaration = (property) => {
    const keywords = /** @type {string[]} */ (vocabularies.get(property));
    let value = '';
    const length = 1 + rng.int(4);
    for (let index = 0; index < length; index++) {
      if (index > 0) value += rng.pick([' ', ' ', ' ', ',', '/']);
      value +=
        keywords.length > 0 && rng.chance(0.4)
          ? rng.pick(keywords)
          : rng.pick(tokens);
    }
    return `${property}:${value}`;
  };

  return Array.from({ length: count }, () => {
    if (rng.chance(0.7)) return `a{${declaration(rng.pick(properties).name)}}`;
    const family = rng.pick(families);
    const length = 2 + rng.int(4);
    const body = Array.from({ length }, () => declaration(rng.pick(family)));
    return `a{${body.join(';')}}`;
  });
}

/**
 * Equal spellings of a computed value: a zero percentage and length, a radius
 * with equal axes, an easing keyword and its curve, a gradient's default first
 * and last stop positions, and a repeated font family.
 *
 * @param {string} value
 * @return {string}
 */
function normalize(value) {
  let result = value
    .replaceAll(/(?<![\d.])0%/gv, '0px')
    .replaceAll(/(?<![\d.])0px 0px/gv, '0px')
    .replaceAll(/\bease(?![\-\w])/gv, 'cubic-bezier(0.25, 0.1, 0.25, 1)');
  if (result.includes('gradient(')) {
    result = result
      .replaceAll(
        /(gradient\((?:[^\(\),]*, )?rgba?\([^\)]*\)) 0px(?=,)/gv,
        '$1'
      )
      .replaceAll(/ 100%(?=\))/gv, '');
  }
  return result.replace(/^([\w\-]+)(?:, \1)+$/v, '$1');
}

/**
 * Runs in the page, so it uses only page globals.
 *
 * @param {[string, string][]} pairs
 * @param {boolean} standards
 * @return {{index: number, property: string, before: string, after: string}[]}
 *   every computed value that is spelled differently
 */
export function pageDiff(pairs, standards) {
  const doc = globalThis.document;
  doc.open();
  doc.write(`${standards ? '<!DOCTYPE html>' : ''}<body></body>`);
  doc.close();
  if ((doc.compatMode === 'CSS1Compat') !== standards) {
    throw new Error(`wrong document mode ${doc.compatMode}`);
  }
  const style = doc.head.appendChild(doc.createElement('style'));
  const differences = [];
  for (const [index, pair] of pairs.entries()) {
    const [before, after] = pair.map((text) => {
      style.textContent = text;
      const rule = /** @type {any} */ (style.sheet).cssRules[0];
      return /** @type {string[]} */ (rule?.style ? [...rule.style] : []);
    });
    if ((before.length === 0) !== (after.length === 0)) {
      differences.push({
        index,
        property: '(declares anything)',
        before: String(before.length),
        after: String(after.length),
      });
      continue;
    }
    const names = [...new Set([...before, ...after])];
    const [first, second] = pair.map((text) => {
      style.textContent = text;
      // A fresh element, so that no transition runs between two styles.
      const element = doc.body.appendChild(doc.createElement('a'));
      const current = globalThis.getComputedStyle(element);
      const values = names.map((name) => current.getPropertyValue(name));
      element.remove();
      return values;
    });
    for (const [position, property] of names.entries()) {
      if (first[position] !== second[position]) {
        differences.push({
          index,
          property,
          before: first[position],
          after: second[position],
        });
      }
    }
  }
  return differences;
}

/**
 * @param {string[]} inputs
 * @return {{pairs: [string, string][], skipped: number}} the inputs the preset
 *   changes, each with its output, and how many it did not finish
 */
function changedByPreset(inputs) {
  const results = processBatched(inputs, { pluginUrl: presetUrl });
  /** @type {[string, string][]} */
  const pairs = [];
  let skipped = 0;
  for (const input of inputs) {
    const output = results.get(input)?.css;
    if (output === undefined) skipped++;
    else if (output !== input) pairs.push([input, output]);
  }
  return { pairs, skipped };
}

/**
 * Keeps the first report of each difference per property and mode.
 *
 * @param {Map<string, string>} reports
 * @param {[string, string][]} pairs
 * @param {ReturnType<typeof pageDiff>} found
 * @param {string} mode
 */
function addReports(reports, pairs, found, mode) {
  for (const { index, property, before, after } of found) {
    if (normalize(before) === normalize(after)) continue;
    const [input, output] = pairs[index];
    const key = `${mode} ${input.slice(2, input.indexOf(':'))} ${property}`;
    if (!reports.has(key)) {
      reports.set(
        key,
        `${mode} ${property}: ${before} => ${after}\n  ${input}\n  ${output}`
      );
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const executablePath = process.env.CHROMIUM_PATH;
  if (!executablePath) {
    console.error('Set CHROMIUM_PATH to a Chromium or Chrome executable.');
    process.exit(2);
  }
  const { seed, count } = parseFuzzArgs({
    defaultCount: 20000,
    defaultSeed: 0x5eed,
  });
  const cases = await generateCases(seed, count);
  const browser = await launchChromium(executablePath);
  /** @type {Map<string, string>} one report per property and mode */
  const reports = new Map();
  let skipped = 0;
  try {
    for (let start = 0; start < cases.length; start += 1000) {
      const inputs = cases.slice(start, start + 1000);
      const run = changedByPreset(inputs);
      const { pairs } = run;
      skipped += run.skipped;
      for (const standards of [true, false]) {
        const found = await browser.evaluate(
          `(${pageDiff})(${JSON.stringify(pairs)}, ${standards})`
        );
        addReports(reports, pairs, found, standards ? 'standards' : 'quirks');
      }
    }
  } finally {
    await browser.close();
  }
  for (const report of reports.values()) console.error(report);
  console.log(
    `${cases.length} rules, seed ${seed}, ${reports.size} distinct differences (${skipped} skipped)`
  );
  // A sweep that skips much of its corpus checked too little to count.
  if (reports.size > 0 || skipped > cases.length * 0.02) {
    process.exit(FAILURE_EXIT_CODE);
  }
}
