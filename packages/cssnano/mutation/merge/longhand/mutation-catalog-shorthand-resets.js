export const name = 'merge-longhand: shorthand resets guard';
export const target = new URL(
  '../../../src/merge/longhand/canonicalize.js',
  import.meta.url
).href;
export const test = new URL(
  '../../../test/merge/longhand/*.js',
  import.meta.url
).href;

const boxReducer = new URL(
  '../../../src/merge/longhand/decl/boxReducer.js',
  import.meta.url
).href;

const borderCandidates = new URL(
  '../../../src/merge/longhand/decl/borderCandidates.js',
  import.meta.url
).href;

const crossKindCoverage = new URL(
  '../../../src/merge/longhand/decl/crossKindCoverage.js',
  import.meta.url
).href;

const classifiedReducers = new URL(
  '../../../src/merge/longhand/classifiedReducers.js',
  import.meta.url
).href;

const shorthandResets = new URL(
  '../../../src/merge/longhand/shorthandResets.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'write a place shorthand beside a property it resets',
    find: '    !context.blockedShorthands.has(alignmentFamily.shorthand)',
    replace: '    true',
  },
  {
    name: 'write a physical box shorthand beside a property it resets',
    target: boxReducer,
    find: '!blocked.has(group.physical.shorthand)',
    replace: 'true',
  },
  {
    name: 'write columns beside a property it resets',
    target: classifiedReducers,
    find: "!context.blockedShorthands.has('columns')",
    replace: 'true',
  },
  {
    name: 'drop a covered shorthand whose other resets matter',
    target: crossKindCoverage,
    find: '!blocked.has(property.name)',
    replace: 'true',
  },
  {
    name: 'drop a border whose reset of border-image matters',
    target: borderCandidates,
    find: '      keepBorder &&',
    replace: '      false &&',
  },
  {
    name: 'ignore a shorthand value that can set what it resets',
    target: shorthandResets,
    find: '        maySetResets(run.tokenLists.get(entry.valueList))',
    replace: '        false',
  },
  {
    name: 'ignore an all that can set what a shorthand resets',
    target: shorthandResets,
    find: "  if ('all' in keys && keys.all) return everyShorthand;",
    replace: '',
  },
  {
    name: 'ignore a substitution that can set what a shorthand resets',
    target: shorthandResets,
    find: '(isSlash || isSubstitutionToken(token))',
    replace: 'isSlash',
  },
  {
    name: 'count a substitution inside a function as one that can set a reset',
    target: shorthandResets,
    find: 'depth === 0 && (isSlash',
    replace: '(isSlash',
  },
  {
    name: 'compare a CSS-wide keyword without decoding its escapes',
    target: shorthandResets,
    find: 'asciiLowerCase(decoded(first))',
    replace: 'asciiLowerCase(first[1])',
  },
];
