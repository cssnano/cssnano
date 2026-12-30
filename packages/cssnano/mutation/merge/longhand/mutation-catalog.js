export const name = 'merge-longhand';
export const target = new URL(
  '../../../src/merge/longhand/decl/borderReducer.js',
  import.meta.url
).href;
// node --test expands this glob; a directory path would resolve to a single
// entry module instead of running every split test file.
export const test = new URL(
  '../../../test/merge/longhand/*.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'mix !important declarations into the normal lane',
    find: `    const laneDecls = live.filter(
      (p) => Boolean(list.at(p).important) === lane && !list.at(p).removed
    );`,
    replace: '    const laneDecls = live.filter((p) => !list.at(p).removed);',
  },
  {
    name: 'let substituted values fill border cells without a barrier',
    find: '  const isBarrier = hasSubstitution(d.value, tokens);',
    replace: '  const isBarrier = false;',
  },
  {
    name: 'reduce segments containing style hacks',
    find: '      hasHack(d.before, d.prop, d.value) ||\n      !(canExplode(d) || isInitialKeyword(d.value))',
    replace: '      !(canExplode(d) || isInitialKeyword(d.value))',
  },
  {
    name: 'drop declarations a later one needs as a fallback',
    target: new URL(
      '../../../src/merge/longhand/decl/borderPrecedence.js',
      import.meta.url
    ).href,
    find: '    !strandsFallback(node, lastNode, features)\n  );',
    replace: '    true\n  );',
  },
];
