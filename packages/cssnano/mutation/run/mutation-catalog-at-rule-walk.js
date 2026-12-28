export const name = 'pipeline-writers: at-rule walk';
export const target = new URL('../../src/run/atRuleWalk.js', import.meta.url)
  .href;
export const test = new URL(
  '../../test/run/customProperties.test.js',
  import.meta.url
).href;

const declarationWalk = new URL(
  '../../src/run/declarationWalk.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'fold a prelude that a style query compares',
    find: '!run.tokenLists.holdsQueriedText(id)',
    replace: 'true',
  },
  {
    name: 'remove comments from a prelude that a style query compares',
    find: 'const cleaned = run.tokenLists.holdsQueriedText(source)',
    replace: 'const cleaned = false',
  },
  {
    name: 'leave the comments of queried text out of the prelude identity',
    find: '(record.preludeId !== result && run.tokenLists.holdsQueriedText(result))',
    replace: 'false',
  },
  {
    name: 'remove the comments at the end of kept text without a semicolon',
    target: declarationWalk,
    find: 'return next === -1;',
    replace: 'return false;',
  },
  {
    name: 'keep a comment after the semicolon that ends kept text',
    target: declarationWalk,
    find: 'if (block.semicolon !== false) return false;',
    replace: '',
  },
  {
    name: 'keep a comment between kept text and a nested at-rule',
    target: declarationWalk,
    find: 'return next === -1;',
    replace: 'return true;',
  },
];
