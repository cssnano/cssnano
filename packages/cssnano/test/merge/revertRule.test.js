import { describe, test } from 'node:test';
import { configureValidated } from '../../src/presets/configurePlugins.js';
import { advancedPresetEntries } from '../../src/presets/advancedPlugins.js';
import {
  presetEntryPlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';
import defaultPreset from '../../src/presets/default.js';
import advancedPreset from '../../src/presets/advanced.js';
import { MERGE_TRANSFORMS, onlyTransform } from './onlyTransform.js';

// A node between two runs of declarations keeps them apart. Chromium 159 and
// Firefox 162 end a run at a nested style rule and at a `@media`, `@supports`,
// `@container` or `@layer` block, but not at `@keyframes`, `@counter-style`,
// `@charset` or an unknown at-rule. Those are guarded too: css-syntax-3
// "consume a block's contents" ends the run at any at-keyword, so browsers may
// change.

const minify = processCSSFactory(defaultPreset);
const minifyAdvanced = processCSSFactory(advancedPreset);
const minifyKeepingEmpty = processCSSFactory((options) =>
  defaultPreset({ ...options, disable: ['discardEmpty'] })
);
const merge = processCSSFactory(onlyTransform([...MERGE_TRANSFORMS]));
const discardEmpty = processCSSFactory(presetEntryPlugin('discardEmpty'));
const discardUnused = processCSSFactory(presetEntryPlugin('discardUnused'));
const discardOverridden = processCSSFactory(
  presetEntryPlugin('discardOverridden')
);
const normalizeCharset = processCSSFactory(
  presetEntryPlugin('normalizeCharset')
);
// Both transforms in one run, where a removal also discards what it empties.
const discardBoth = processCSSFactory(
  configureValidated(
    advancedPresetEntries.filter(
      ([, name]) => name === 'discardUnused' || name === 'discardEmpty'
    ),
    { browserslist: { query: 'ie 11' } }
  )
);

// The charset visit shares the walk of discardEmpty when both are on.
const discardAndCharset = processCSSFactory(
  configureValidated(
    advancedPresetEntries.filter(
      ([, name]) => name === 'normalizeCharset' || name === 'discardEmpty'
    ),
    { browserslist: { query: 'ie 11' } }
  )
);

const runs = [
  '.a{color:red;.b{}color:revert-rule}',
  '.a{color:red;@media print{}color:revert-rule}',
  '@scope (.a){color:red;.b{}color:revert-rule}',
  // The top level of a fragment that is later placed in a rule.
  'color:red;.b{}color:revert-rule',
  'color:red;@media print{}color:revert-rule',
];

describe('the runs that revert-rule tells apart', () => {
  for (const css of runs) {
    test(`are not merged in ${css}`, merge.passthroughCSS(css));
    test(`are not joined by discardEmpty in ${css}`, async () => {
      await discardEmpty.passthroughCSS(css)();
    });
  }

  test(
    'are not read across by the longhand merge when the rule rolls a property back',
    merge.passthroughCSS(
      '.a{margin-top:1px;.b{}margin:2px;color:red;color:revert-rule}'
    )
  );

  test(
    'are not joined by removing an unused keyframes rule with discardEmpty on',
    discardBoth.passthroughCSS(
      '.a{color:red;@keyframes k{to{top:0}}color:revert-rule}'
    )
  );

  test(
    'are not joined by removing an unused keyframes rule between them',
    discardUnused.passthroughCSS(
      '.a{color:red;@keyframes k{to{top:0}}color:revert-rule}'
    )
  );

  test(
    'do not stop discardUnused from removing a rule that nothing stands before',
    discardUnused.processCSS(
      '.a{@keyframes k{to{top:0}}color:red;color:revert-rule}',
      '.a{color:red;color:revert-rule}'
    )
  );

  test(
    'keep the name of an unused keyframes rule between them out of renaming',
    minifyAdvanced.processCSS(
      '@keyframes long{to{left:9px}}.z{animation:long 1s}@scope (.a){color:red;@keyframes a{to{top:0}}color:revert-rule}',
      '@keyframes long{to{left:9px}}.z{animation:long 1s}@scope (.a){color:red;@keyframes a{to{top:0}}color:revert-rule}'
    )
  );

  test(
    'are not made by merging an attr() whose type a substitution gives',
    merge.passthroughCSS('.a{color:red}.a{color:attr(x var(--t))}')
  );

  for (const name of ['keyframes', 'counter-style']) {
    test(
      `are not joined by removing an overridden ${name} rule between them`,
      discardOverridden.passthroughCSS(
        `.a{color:red;@${name} k{}color:revert-rule}@${name} k{}`
      )
    );
  }

  test(
    'are not joined by removing a nested charset between them',
    normalizeCharset.passthroughCSS(
      '.a{color:red;@charset "utf-8";color:revert-rule}'
    )
  );

  test(
    'are not joined by removing a nested charset with discardEmpty on',
    discardAndCharset.passthroughCSS(
      '.a{color:red;@charset "utf-8";color:revert-rule}'
    )
  );

  test(
    'are not joined by removing a top-level charset between them',
    normalizeCharset.passthroughCSS(
      'color:red;@charset "utf-8";color:revert-rule'
    )
  );

  test(
    'are not joined by copying the charset between them to the top',
    normalizeCharset.processCSS(
      'color:red;@charset "utf-8";color:revert-rule;a{content:"©"}',
      '@charset "utf-8";color:red;@charset "utf-8";color:revert-rule;a{content:"©"}'
    )
  );

  test(
    'do not stop normalizeCharset from removing the charsets before them',
    normalizeCharset.processCSS(
      '@charset "utf-8";@charset "a";color:red;color:revert-rule',
      'color:red;color:revert-rule'
    )
  );

  test(
    'do not make normalizeCharset repeat a charset that is already at the top',
    normalizeCharset.passthroughCSS(
      '@charset "utf-8";color:red;color:revert-rule;a{content:"©"}'
    )
  );

  test(
    'do not stop normalizeCharset from removing a top-level charset between independent runs',
    normalizeCharset.processCSS(
      'color:revert-rule;@charset "utf-8";top:0',
      'color:revert-rule;top:0'
    )
  );

  test(
    'do not stop discardOverridden from removing a rule in an independent container',
    discardOverridden.processCSS(
      '.a{color:revert-rule;@keyframes k{}top:0}@keyframes k{}',
      '.a{color:revert-rule;top:0}@keyframes k{}'
    )
  );

  test(
    'do not stop normalizeCharset from removing a charset in an independent container',
    normalizeCharset.processCSS(
      '.a{color:revert-rule;@charset "utf-8";top:0}',
      '.a{color:revert-rule;top:0}'
    )
  );

  test(
    'do not stop discardEmpty from removing a rule in an independent container',
    discardEmpty.processCSS(
      '.a{color:revert-rule;.b{}top:0}',
      '.a{color:revert-rule;top:0}'
    )
  );

  const leading = ['@charset "x";', '@media screen{}'];

  for (const atRule of leading) {
    test(
      `do not stop the default preset from removing a leading ${atRule}`,
      minify.processCSS(
        `.a{${atRule}color:red;@media print{top:0}color:revert-rule}`,
        '.a{color:red;@media print{top:0}color:revert-rule}'
      )
    );
  }

  test(
    'do not stop discardDuplicates from removing a leading repeated at-rule',
    minify.processCSS(
      '.a{@media screen{left:0}color:red;@media print{top:0}color:revert-rule;@media screen{left:0}}',
      '.a{color:red;@media print{top:0}color:revert-rule;@media screen{left:0}}'
    )
  );

  test(
    'do not stop normalizeCharset from removing a leading charset with discardEmpty off',
    minifyKeepingEmpty.processCSS(
      '.a{@charset "x";color:red;@media print{top:0}color:revert-rule}',
      '.a{color:red;@media print{top:0}color:revert-rule}'
    )
  );

  // Where runs stay apart, any node with something before it stays: one rule
  // for every transform, rather than finding where the last run ends.
  for (const node of ['.b{}', '@media print{}']) {
    test(
      `keep a ${node} after the last declaration from discardEmpty`,
      discardEmpty.passthroughCSS(`.a{color:red;color:revert-rule;${node}}`)
    );
  }

  test(
    'keep a rule before an empty last declaration, which discardEmpty removes',
    discardEmpty.processCSS(
      '.a{color:red;color:revert-rule;.b{}top:}',
      '.a{color:red;color:revert-rule;.b{}}'
    )
  );

  test(
    'do not stop discardEmpty from removing an empty declaration between them',
    discardEmpty.processCSS(
      '.a{color:red;top:;color:revert-rule}',
      '.a{color:red;color:revert-rule}'
    )
  );
});
