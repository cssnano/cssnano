// Checks the property data against Chromium: the initial values that
// postcss-reduce-initial swaps with `initial`, and the longhands of each
// shorthand.
//
//   CHROMIUM_PATH=/usr/bin/chromium-browser node util/browserData.js
//
// Run it after `pnpm acquire`.
import { readFileSync } from 'node:fs';
import { launchChromium } from './chromium.js';
import {
  longhandsOf,
  resolveProperty,
} from '../packages/cssnano/src/ir/propertyTable.js';

/**
 * @typedef {{longhand: string, ofValue: string, ofInitial: string}} Computed
 * @typedef {{name: string, value: string, supported: boolean, accepted: boolean, computed: Computed[]}} InitialResult
 * @typedef {{name: string, longhands: string[]}} Expansion the longhands the browser gives a property
 */

// Styles without which some computed values would hide a difference: a border
// width computes to zero without a border style, for example.
const context =
  'border-style:solid;outline-style:solid;column-rule-style:solid;color:rgb(1,2,3);font-size:20px;position:relative';

// The page functions are sent to Chromium as source text, so they use only
// their argument and page globals.

/**
 * @param {{values: [string, string][], styles: string}} options
 * @return {InitialResult[]}
 */
function pageInitialValues({ values, styles }) {
  const element = globalThis.document.body.appendChild(
    globalThis.document.createElement('div')
  );
  return values.map(([name, value]) => {
    const supported = globalThis.CSS.supports(name, 'initial');
    const accepted = globalThis.CSS.supports(name, value);
    element.style.cssText = '';
    element.style.setProperty(name, 'initial');
    const longhands = [...element.style];
    const read = (declared) => {
      element.style.cssText = styles;
      element.style.setProperty(name, declared);
      const style = globalThis.getComputedStyle(element);
      return longhands.map((longhand) => style.getPropertyValue(longhand));
    };
    const ofValue = read(value);
    const ofInitial = read('initial');
    return {
      name,
      value,
      supported,
      accepted,
      computed: longhands.map((longhand, i) => ({
        longhand,
        ofValue: ofValue[i],
        ofInitial: ofInitial[i],
      })),
    };
  });
}

/**
 * @param {string[]} names
 * @return {Expansion[]} the longhands the CSSOM reports for each property
 */
function pageExpansions(names) {
  const { style } = globalThis.document.createElement('div');
  return names.map((name) => {
    style.cssText = '';
    style.setProperty(name, 'initial');
    return { name, longhands: [...style] };
  });
}

/**
 * @param {InitialResult[]} results
 * @return {string[]} the values that differ from `initial`
 */
export function initialValueErrors(results) {
  return results.flatMap(({ name, value, supported, accepted, computed }) => {
    if (!supported) return [];
    if (!accepted) return [`${name}:${value} is not accepted`];
    return computed
      .filter(({ ofValue, ofInitial }) => ofValue !== ofInitial)
      .map(
        ({ longhand, ofValue, ofInitial }) =>
          `${name}:${value} computes ${longhand} to ${ofValue}, initial to ${ofInitial}`
      );
  });
}

/** @param {string} name */
const isWebkit = (name) => name.startsWith('-webkit-');

/**
 * The longhands the preset takes a property to set.
 *
 * @param {string} name
 */
const writtenBy = (name) => longhandsOf(resolveProperty(name).name);

/**
 * @param {Expansion[]} expansions
 * @return {string[]} the longhands a property sets without the data saying so
 */
export function missingLonghands(expansions) {
  return expansions.flatMap(({ name, longhands }) => {
    const written = new Set(writtenBy(name));
    return longhands
      .filter(
        (longhand) =>
          !isWebkit(longhand) &&
          !writtenBy(longhand).every((leaf) => written.has(leaf))
      )
      .map((longhand) => `${name} sets ${longhand}`);
  });
}

/**
 * @param {{evaluate: (expression: string) => Promise<any>}} browser
 * @param {Function} pageFunction
 * @param {unknown} argument
 */
const inPage = (browser, pageFunction, argument) =>
  browser.evaluate(`(${pageFunction})(${JSON.stringify(argument)})`);

/** @param {string} path relative to the cssnano sources */
const readData = (path) =>
  JSON.parse(
    readFileSync(
      new URL(`../packages/cssnano/src/${path}`, import.meta.url),
      'utf8'
    )
  );

if (import.meta.url === `file://${process.argv[1]}`) {
  const executablePath = process.env.CHROMIUM_PATH;
  if (!executablePath) {
    console.error('Set CHROMIUM_PATH to a Chromium or Chrome executable.');
    process.exit(2);
  }
  const { properties } = readData('ir/data/properties.json');
  const values = ['fromInitial', 'toInitial'].flatMap((file) =>
    Object.entries(readData(`plugins/postcss-reduce-initial/data/${file}.json`))
  );
  const browser = await launchChromium(executablePath);
  let errors = 0;
  /**
   * @param {string} check
   * @param {string[]} found
   * @param {string} summary
   */
  const report = (check, found, summary) => {
    for (const line of found) console.error(`${check}: ${line}`);
    console.log(`${check}: ${summary}, ${found.length} errors`);
    errors += found.length;
  };
  try {
    const initial = await inPage(browser, pageInitialValues, {
      values,
      styles: context,
    });
    report(
      'initial values',
      initialValueErrors(initial),
      `${initial.filter((result) => result.supported).length} of ${values.length} supported`
    );

    const expansions = await inPage(
      browser,
      pageExpansions,
      Object.keys(properties)
    );
    report(
      'shorthands',
      missingLonghands(expansions),
      `${expansions.length} properties`
    );
  } finally {
    await browser.close();
  }
  process.exit(errors === 0 ? 0 : 1);
}
