export const name = 'merge-runs';

/**
 * @param {string} path
 * @return {string}
 */
function source(path) {
  return new URL(`../../src/${path}`, import.meta.url).href;
}

export const target = source('plugins/postcss-discard-empty/discardRecords.js');
export const test = new URL(
  '../../test/merge/revertRule.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'discardEmpty removes a node between two runs',
    target: source('plugins/postcss-discard-empty/discardRecords.js'),
    find: '  if (separates) return false;\n',
    replace: '',
  },
  {
    name: 'discardEmpty keeps the nodes after the last declaration',
    target: source('plugins/postcss-discard-empty/discardRecords.js'),
    find: '      if (entry === last) beforeLast = false;\n',
    replace: '',
  },
  {
    name: 'an empty last declaration keeps the nodes before it',
    target: source('plugins/postcss-discard-empty/discardRecords.js'),
    find: '      !shouldDiscard(context, record, 0, false, false, false)\n',
    replace: '      true\n',
  },
  {
    name: 'a guarded removal joins two runs',
    target: source('ir/treeEdits.js'),
    find: '  if (separatesDependentRuns(records, tokenLists, index)) return false;\n',
    replace: '',
  },
  {
    name: 'a transform removal with discardEmpty joins two runs',
    target: source('plugins/postcss-discard-empty/discardRecords.js'),
    find: '  if (!remove(records, tokenLists, index)) return;\n',
    replace: '  removeUnchecked(records, index);\n',
  },
  {
    name: 'a transform removal joins two runs',
    target: source('run/walkUp.js'),
    find: '            remove(records, context.tokenLists, index);',
    replace: '            records.detach(index);',
  },
  {
    name: 'an overridden at-rule between two runs is removed',
    target: source('run/overridable.js'),
    find: '      remove(records, tokenLists, index);',
    replace: '      records.detach(index);',
  },
  {
    name: 'the walk that discards empty entries lets a charset between two runs go',
    target: source('plugins/postcss-discard-empty/discardRecords.js'),
    find: 'this.visitor.visit(index, separates);',
    replace: 'this.visitor.visit(index, false);',
  },
  {
    name: 'a nested charset between two runs is removed',
    target: source('plugins/postcss-normalize-charset/charset.js'),
    find: '    } else if (!separates) {',
    replace: '    } else {',
  },
  {
    name: 'a top-level charset between two runs is removed',
    target: source('plugins/postcss-normalize-charset/charset.js'),
    find: 'for (const index of charsets) remove(records, context.tokenLists, index);',
    replace: 'for (const index of charsets) removeUnchecked(records, index);',
  },
  {
    name: 'a charset at the head stays as a separator',
    target: source('ir/independence.js'),
    find: '    records.links.prevSibling(index) !== -1 &&\n',
    replace: '',
  },
  {
    name: 'a declaration counts as a separator',
    target: source('ir/independence.js'),
    find: ' &&\n    isRuleOrAtRuleKind(records.entry(index).kind)',
    replace: '',
  },
  {
    name: 'the longhand merge reads across an empty rule',
    target: source('merge/longhand/recordDeclarations.js'),
    find: '      (record.kind === RULE &&\n        keepsRunsApart(records, context.tokenLists, container))',
    replace: '      false',
  },
];
