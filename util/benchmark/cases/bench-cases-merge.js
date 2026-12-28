import { existsSync } from 'node:fs';
import postcss from 'postcss';

const onlyTransformPath =
  '../../../packages/cssnano/test/merge/onlyTransform.js';
const basePlugins = {
  mergeLonghand: 'postcss-merge-longhand',
  discardDuplicates: 'postcss-discard-duplicates',
  mergeRules: 'postcss-merge-rules',
};

/**
 * The creator of the plugin that runs one merge transform alone. A revision
 * with the test helper exposes `onlyTransform`; an earlier one has a plugin
 * per transform, so the same case runs on both sides of a comparison.
 *
 * @param {'mergeLonghand' | 'discardDuplicates' | 'mergeRules'} transform
 * @returns {Promise<(options: object) => import('postcss').Plugin>}
 */
async function loadTransform(transform) {
  if (existsSync(new URL(onlyTransformPath, import.meta.url))) {
    const { onlyTransform } = await import(onlyTransformPath);
    return onlyTransform([transform]);
  }
  const module = await import(
    `../../../packages/cssnano/src/plugins/${basePlugins[transform]}/index.js`
  );
  return module.default;
}

// A revision before the plan-level targets reads them under the browserTargets
// symbol, so the case passes the key of the side it runs against. Otherwise
// the older side ignores the targets and gets the test targets instead.
const targetsModule =
  await import('../../../packages/cssnano/src/utils/browserTargets.js');
const targetOptions = (/** @type {object} */ targets) =>
  'browserTargets' in targetsModule
    ? { [targetsModule.browserTargets]: targets }
    : { browserslist: targets };

const creators = {
  mergeLonghand: await loadTransform('mergeLonghand'),
  discardDuplicates: await loadTransform('discardDuplicates'),
  mergeRules: await loadTransform('mergeRules'),
  dedupeThenMerge: await loadTransform('dedupeThenMerge'),
};

/**
 * A case that runs one merge transform alone, so the other merge transforms
 * do not change what it measures.
 *
 * @param {keyof typeof creators} transform
 * @param {string} css
 * @param {{ browserslist?: object }} [options] the browser targets, as a preset takes them
 */
function mergeCase(transform, css, options = {}) {
  return {
    plugin: 'merge-transforms',
    createProcessor() {
      const targets = Object.freeze({ ...options.browserslist });
      return postcss([creators[transform](targetOptions(targets))]);
    },
    css,
  };
}

// Repeated rules, repeated @media blocks and duplicate declarations.
const duplicatesDense = Array.from({ length: 200 }, (_, index) => {
  const rule = `.dup-${index % 50}{color:red;color:red;width:${index % 7}px}`;
  const media = `@media (min-width:${index % 20}px){.m-${index % 10}{margin:0;margin:0}}`;
  return `${rule}${media}.u-${index}{--v:${index};--v:${index}}`;
}).join('');

/* Focused merge-longhand cases: the no-op negative path (single standalone
 * shorthands, and multi-declaration rules that revert), and the concrete
 * leaf-to-side and leaf-to-component merges the refactor must not slow down. */
/* Physical and flow-relative declarations across the box groups. The default
 * targets block creating the newer shorthands; modern targets allow them. */
const flowRelativeBoxCSS = Array.from(
  { length: 500 },
  (_, index) =>
    `.flow-${index}{margin:1px;margin-block:2px;margin-inline:${index}px;padding-inline-start:1cap;padding-left:2px;padding-right:2px;inset-block:0 1px;inset-block-start:2px;top:0;scroll-margin-top:1px;scroll-margin-block-start:2px;scroll-margin-block-end:2px}`
).join('');

export const mergeCases = {
  'longhand-rule-merging': mergeCase(
    'mergeLonghand',
    Array.from(
      { length: 200 },
      (_, index) =>
        `.box-${index}{margin-top:1px;margin-right:2px;margin-bottom:1px;margin-left:2px;padding-top:3px;padding-right:4px;padding-bottom:3px;padding-left:4px}`
    ).join('')
  ),
  'merge-longhand-noop-singles': mergeCase(
    'mergeLonghand',
    Array.from(
      { length: 500 },
      (_, index) =>
        `.noop-${index}{border:1px solid red;margin:1px 2px 3px 4px;padding:5px 6px}`
    ).join('')
  ),
  'merge-longhand-noop-border-multi': mergeCase(
    'mergeLonghand',
    Array.from(
      { length: 500 },
      (_, index) =>
        `.revert-${index}{border:1px solid red;border-top:2px dashed blue}`
    ).join('')
  ),
  'merge-longhand-cleanup-retention': mergeCase(
    'mergeLonghand',
    Array.from(
      { length: 500 },
      (_, index) =>
        `.retention-${index}{border-top-width:1px;border-top-width:calc(1px);border-top-width:env(top-width);border-top-width:1px\\9;border-top-style:solid;border-top-color:red;border-top-width:2px!important;border-top-width:calc(2px)!important;border-top-width:env(important-top-width)!important;border-top-width:2px\\9!important;border-top-style:dashed!important;border-top-color:blue!important;margin-top:1px;margin-top:calc(1px);margin-top:env(margin-top);margin-top:1px\\9;margin-top:2px!important;margin-top:calc(2px)!important;margin-top:env(important-margin-top)!important;margin-top:2px\\9!important}`
    ).join('')
  ),
  'merge-longhand-leaf-to-side': mergeCase(
    'mergeLonghand',
    Array.from(
      { length: 500 },
      (_, index) =>
        `.leaf-side-${index}{border-top-width:1px;border-top-style:solid;border-top-color:red}`
    ).join('')
  ),
  'merge-longhand-leaf-to-component': mergeCase(
    'mergeLonghand',
    Array.from(
      { length: 500 },
      (_, index) =>
        `.leaf-component-${index}{border-top-width:1px;border-right-width:1px;border-bottom-width:1px;border-left-width:1px}`
    ).join('')
  ),
  'merge-longhand-side-to-border': mergeCase(
    'mergeLonghand',
    Array.from(
      { length: 500 },
      (_, index) =>
        `.side-border-${index}{border-top:1px solid red;border-right:1px solid red;border-bottom:1px solid red;border-left:1px solid red}`
    ).join('')
  ),
  'merge-longhand-component-to-border': mergeCase(
    'mergeLonghand',
    Array.from(
      { length: 500 },
      (_, index) =>
        `.component-border-${index}{border-width:1px;border-style:solid;border-color:red}`
    ).join('')
  ),
  // Two-component families, whose values are written without an array.
  'merge-longhand-pairs': mergeCase(
    'mergeLonghand',
    Array.from(
      { length: 500 },
      (_, index) =>
        `.pairs-${index}{row-gap:${index}px;column-gap:2px;overflow-x:hidden;overflow-y:hidden;overscroll-behavior-x:auto;overscroll-behavior-y:contain;align-content:center;justify-content:start;padding-block-start:1px;padding-block-end:2px}`
    ).join('')
  ),
  'merge-longhand-columns': mergeCase(
    'mergeLonghand',
    Array.from(
      { length: 200 },
      (_, index) =>
        `.columns-${index}{columns:12em auto;column-width:${index + 1}px;column-count:2}`
    ).join('')
  ),
  'merge-longhand-columns-height-guard': mergeCase(
    'mergeLonghand',
    Array.from(
      { length: 200 },
      (_, index) =>
        `.column-height-${index}{columns:30em/**//10em;column-width:${index + 1}px;column-count:2}`
    ).join('')
  ),
  'merge-longhand-flow-relative': mergeCase(
    'mergeLonghand',
    flowRelativeBoxCSS
  ),
  'merge-longhand-flow-relative-modern': mergeCase(
    'mergeLonghand',
    flowRelativeBoxCSS,
    { browserslist: { query: ['chrome 120'] } }
  ),
  'merge-rules-dense': mergeCase(
    'mergeRules',
    Array.from(
      { length: 200 },
      (_, index) =>
        `.dense-${index}{color:red;background:#fff;border:0;font-weight:700}`
    ).join('')
  ),
  'merge-rules-sparse': mergeCase(
    'mergeRules',
    Array.from(
      { length: 200 },
      (_, index) => `.sparse-${index}{--value:${index}}`
    ).join('')
  ),
  'merge-rules-dependency-rich': mergeCase(
    'mergeRules',
    Array.from({ length: 80 }, (_, index) =>
      [
        `.card-${index}{color:red;display:grid;gap:1rem}`,
        `.card-${index}{color:red;font-weight:${index % 2 ? '700' : '400'}}`,
        `.feature-${index}{color:red;display:grid;gap:1rem}`,
        `@media (width >= ${index + 320}px){.card-${index}{display:grid;gap:1rem}}`,
        `@supports (selector(:has(*))){.card-${index}:has(img){color:red;display:grid}}`,
      ].join('')
    ).join('')
  ),
  'merge-rules-reseed-cascade': mergeCase(
    'mergeRules',
    Array.from({ length: 24 }, (_, index) => {
      const query = index < 12 ? '(max-width: 767px)' : '(min-width: 768px)';
      const previousBoundary =
        index === 0 ? '' : `.shared-${index - 1}{color:red;display:block}`;
      const noise = Array.from(
        { length: 80 },
        (unused, noiseIndex) =>
          `.component-${index}-${noiseIndex}{--value:${index}-${noiseIndex}}`
      ).join('');
      return `@media ${query}{${previousBoundary}${noise}.shared-${index}{color:red;display:block}}`;
    }).join('')
  ),
  'merge-rules-join-absorbing': mergeCase(
    'mergeRules',
    Array.from(
      { length: 2000 },
      (_, index) =>
        `.join-${index}{color:red;width:1px}.noise-${index}{--v:${index}}`
    ).join('')
  ),
  // Few rules, each a block of declarations, comments and nested rules.
  'merge-rules-nested-declarations': mergeCase(
    'mergeRules',
    Array.from({ length: 12 }, (_, index) => {
      const body = Array.from(
        { length: 60 },
        (unused, noiseIndex) =>
          `/* ${index}-${noiseIndex} */--v${noiseIndex}:${noiseIndex};`
      ).join('');
      return `.host-${index}{${body}.leaf-${index}{color:red;display:block}}`;
    }).join('')
  ),
  // As in picnic: a block joins its counterpart only after the block after it.
  'merge-rules-media-runs': mergeCase(
    'mergeRules',
    [
      ...Array.from(
        { length: 60 },
        (_, index) =>
          `@media (min-width:${index + 1}px){.display-${index}{display:none}}`
      ),
      ...Array.from(
        { length: 61 },
        (_, index) =>
          `@media (min-width:${index}px){.offset-${index}{margin-left:1px}}`
      ),
    ].join('')
  ),
  // Repeated rules, repeated @media blocks and duplicate declarations.
  'merge-duplicates-dense': mergeCase('discardDuplicates', duplicatesDense),
  // The dedupe of the same input, then the rule merge that follows it.
  'merge-pass-duplicates': mergeCase('dedupeThenMerge', duplicatesDense),
};
