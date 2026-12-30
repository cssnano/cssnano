// Every mutation catalog, and the checks that judge it. `test: true` reruns
// the catalog's test file against each mutant; `suites` names the module of
// fuzz suites that judge it in the oracle check. Add a new catalog here only.
const mergeRulesSuites = new URL(
  '../script/merge/rules/mutationSuites.js',
  import.meta.url
);
const duplicatesSuites = new URL(
  '../script/merge/duplicates/mutationSuites.js',
  import.meta.url
);

const catalogUrl = (path) => new URL(path, import.meta.url);

export const catalogs = [
  {
    url: new URL(
      './postcss-discard-empty/mutation-catalog.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './postcss-discard-comments/mutation-catalog.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './postcss-normalize-whitespace/mutation-catalog.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './postcss-normalize-positions/mutation-catalog.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL('./merge/longhand/mutation-catalog.js', import.meta.url),
    test: true,
    suites: mergeRulesSuites,
  },
  {
    url: new URL('./ir/mutation-catalog-kept-comments.js', import.meta.url),
    test: true,
  },
  {
    url: new URL('./run/mutation-catalog-walk-values.js', import.meta.url),
    test: true,
  },
  {
    url: new URL('./run/mutation-catalog-fold.js', import.meta.url),
    test: true,
  },
  {
    url: new URL('./run/mutation-catalog-at-rule-walk.js', import.meta.url),
    test: true,
  },
  {
    url: catalogUrl('./run/mutation-catalog-misplaced-at-rules.js'),
    test: true,
  },
  {
    url: new URL(
      './postcss-unique-selectors/mutation-catalog-writers.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './postcss-reduce-idents/mutation-catalog-writers.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './postcss-reduce-idents/mutation-catalog-counter-writers.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './postcss-reduce-idents/mutation-catalog-grid-writers.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './postcss-reduce-idents/mutation-catalog-substituted-names.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './postcss-merge-idents/mutation-catalog-rewrite-writer.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './merge/longhand/mutation-catalog-validity.js',
      import.meta.url
    ),
    test: true,
    suites: mergeRulesSuites,
  },
  {
    url: new URL(
      './merge/longhand/mutation-catalog-candidates.js',
      import.meta.url
    ),
    test: true,
    suites: mergeRulesSuites,
  },
  {
    url: new URL(
      './merge/longhand/mutation-catalog-reset-gates.js',
      import.meta.url
    ),
    test: true,
    suites: mergeRulesSuites,
  },
  {
    url: new URL(
      './merge/longhand/mutation-catalog-pair-families.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './merge/longhand/mutation-catalog-pair-reducer.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './merge/longhand/mutation-catalog-grid-placement.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './merge/longhand/mutation-catalog-list-style.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './merge/longhand/mutation-catalog-background-overrides.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './merge/longhand/mutation-catalog-text-forms.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './merge/longhand/mutation-catalog-shorthand-resets.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL('./merge/duplicates/mutation-catalog.js', import.meta.url),
    suites: duplicatesSuites,
    test: true,
  },
  {
    url: new URL('./merge/duplicates/mutation-catalog-ids.js', import.meta.url),
    suites: duplicatesSuites,
    test: true,
  },
  {
    url: new URL('./merge/rules/mutation-catalog.js', import.meta.url),
    suites: mergeRulesSuites,
    test: true,
  },
  {
    url: new URL('./merge/rules/mutation-catalog-scan.js', import.meta.url),
    suites: mergeRulesSuites,
    test: true,
  },
  {
    url: new URL('./merge/rules/mutation-catalog-rollback.js', import.meta.url),
    test: true,
  },
  {
    url: new URL(
      './merge/duplicates/mutation-catalog-rollback.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL('./merge/mutation-catalog-runs.js', import.meta.url),
    test: true,
  },
  {
    url: new URL('./merge/rules/mutation-catalog-cache.js', import.meta.url),
    test: true,
  },
  {
    url: new URL('./merge/rules/mutation-catalog-links.js', import.meta.url),
    test: true,
  },
  {
    url: new URL('./merge/rules/mutation-catalog-moves.js', import.meta.url),
    test: true,
  },
  {
    url: new URL(
      './merge/rules/mutation-catalog-move-check.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './merge/rules/mutation-catalog-selector-writers.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './merge/longhand/mutation-catalog-writers.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL(
      './merge/longhand/decl/mutation-catalog-radius-writers.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL('./ir/tree/mutation-catalog-nesting.js', import.meta.url),
    test: true,
  },
  {
    url: new URL('./values/mutation-catalog-buffer.js', import.meta.url),
    test: true,
  },
  {
    url: new URL(
      './merge/longhand/mutation-catalog-components.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: new URL('./values/mutation-catalog-hex-escapes.js', import.meta.url),
    test: true,
  },
  {
    url: new URL(
      './postcss-minify-selectors/mutation-catalog-fixed-point.js',
      import.meta.url
    ),
    test: true,
  },
  {
    url: catalogUrl('./run/mutation-catalog-property-names.js'),
    test: true,
  },
  {
    url: catalogUrl('./run/mutation-catalog-function-names.js'),
    test: true,
  },
  {
    url: catalogUrl('./ir/tree/mutation-catalog-at-rule-names.js'),
    test: true,
  },
  {
    url: catalogUrl('./ir/tree/mutation-catalog-declaration-write-back.js'),
    test: true,
  },
  {
    url: catalogUrl('./postcss-convert-values/mutation-catalog-unit-case.js'),
    test: true,
  },
  {
    url: catalogUrl('./postcss-minify-params/mutation-catalog-unit-case.js'),
    test: true,
  },
];

// `merge` is the merge gate: the rule merging, duplicate discarding and
// link catalogs, not every merge catalog; the longhand catalogs run with
// `--all`.
//
// A group is what one command judges: each run names its catalogs, the check
// that judges them and whether unkilled mutants fail it. The unit tests must
// kill every rule mutant. The oracle group measures what the fuzzers can see,
// so it is not part of the gate.
const mergeRules = {
  check: 'test',
  allowUnkilled: false,
  catalogs: [
    catalogUrl('./merge/rules/mutation-catalog.js'),
    catalogUrl('./merge/rules/mutation-catalog-scan.js'),
  ],
};
const mergeRulesOracle = {
  check: 'oracle',
  allowUnkilled: true,
  catalogs: mergeRules.catalogs,
};
const mergeDuplicates = {
  check: 'oracle',
  allowUnkilled: true,
  catalogs: [
    catalogUrl('./merge/duplicates/mutation-catalog.js'),
    catalogUrl('./merge/duplicates/mutation-catalog-ids.js'),
  ],
};
const mergeSelectorWriters = {
  check: 'test',
  allowUnkilled: false,
  catalogs: [catalogUrl('./merge/rules/mutation-catalog-selector-writers.js')],
};
// The move check's mutants must all die under the rules' own tests.
const mergeMoveCheck = {
  check: 'test',
  allowUnkilled: false,
  catalogs: [catalogUrl('./merge/rules/mutation-catalog-move-check.js')],
};
// The cache mutants must all die under the rules' own tests: a survivor is a
// stale read the tests do not see.
const mergeCache = {
  check: 'test',
  allowUnkilled: false,
  catalogs: [catalogUrl('./merge/rules/mutation-catalog-cache.js')],
};

// The link checks' exceptions are judged by the rules' tests under checks,
// which the fuzz oracles never run.
const mergeLinks = {
  check: 'test',
  allowUnkilled: false,
  catalogs: [
    catalogUrl('./merge/rules/mutation-catalog-links.js'),
    catalogUrl('./merge/rules/mutation-catalog-moves.js'),
  ],
};

// The rollback mutants must all die under the tests of what they guard.
const mergeRollback = {
  check: 'test',
  allowUnkilled: false,
  catalogs: [
    catalogUrl('./merge/mutation-catalog-runs.js'),
    catalogUrl('./merge/rules/mutation-catalog-rollback.js'),
    catalogUrl('./merge/duplicates/mutation-catalog-rollback.js'),
  ],
};

export const groups = {
  'merge-rules': [mergeRules],
  'merge-rules-oracle': [mergeRulesOracle],
  'merge-duplicates': [mergeDuplicates],
  'merge-selector-writers': [mergeSelectorWriters],
  'merge-cache': [mergeCache],
  'merge-move-check': [mergeMoveCheck],
  'merge-links': [mergeLinks],
  'merge-rollback': [mergeRollback],
  merge: [
    mergeRules,
    mergeDuplicates,
    mergeSelectorWriters,
    mergeCache,
    mergeMoveCheck,
    mergeLinks,
    mergeRollback,
  ],
};
