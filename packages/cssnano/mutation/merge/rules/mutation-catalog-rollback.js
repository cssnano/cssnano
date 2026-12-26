export const name = 'merge-rules-rollback';

/**
 * @param {string} path
 * @return {string}
 */
function source(path) {
  return new URL(`../../../src/${path}`, import.meta.url).href;
}

export const target = source('merge/rules/merge.js');
export const test = new URL(
  '../../../test/merge/rules/revertRule.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'same-selector rules join whatever they roll back',
    target: source('merge/rules/merge.js'),
    find: '!areIndependentContainers(mergeState.records,',
    replace: '!Boolean(mergeState.records,',
  },
  {
    name: 'a split ignores the declarations that stay',
    target: source('ir/declarations.js'),
    find: '    (declaration) => !staying.ties(tokenLists, declaration)',
    replace: '    () => true',
  },
  {
    name: 'a split ignores the declarations that stay in the later rule',
    target: source('ir/declarations.js'),
    find: '      staying.add(tokenLists, laterRuleDeclarations[index]);',
    replace: '      void index;',
  },
  {
    name: 'a split ignores the declarations that stay in the earlier rule',
    target: source('ir/declarations.js'),
    find: 'if (!leaving.has(declaration)) staying.add(tokenLists, declaration);',
    replace: 'void leaving;',
  },
  {
    name: 'siblings join whatever their declarations roll back',
    target: source('merge/rules/nonAdjacentMerge.js'),
    find: '!areIndependentContainers(records,',
    replace: '!Boolean(records,',
  },
  {
    name: 'siblings join around the runs of their container',
    target: source('merge/rules/nonAdjacentMerge.js'),
    find: '  if (keepsRunsApart(records, block.index)) return false;\n',
    replace: '',
  },
  {
    name: 'a declaration join reaches around the runs of its container',
    target: source('merge/rules/declarationJoin.js'),
    find: 'keepsRunsApart(mergeState.records, block.index)',
    replace: 'false',
  },
  {
    name: 'an override that its rule takes back excuses a down-move',
    target: source('merge/rules/overriddenWrites.js'),
    find: '        !containerRollsBack(',
    replace: '        !(() => false)(',
  },
  {
    name: 'a custom function cannot give revert-rule',
    target: source('ir/tokenLists.js'),
    find: "if (name.startsWith('--')) return true;",
    replace: 'if (false) return true;',
  },
  {
    name: 'an attr() type cannot give revert-rule',
    target: source('ir/tokenLists.js'),
    find: "return name === 'type' ||",
    replace: 'return false ||',
  },
  {
    name: 'another substitution cannot give an attr() type',
    target: source('ir/tokenLists.js'),
    find: "(name !== 'attr' && isSubstitutionFunction(name))",
    replace: 'false',
  },
];
