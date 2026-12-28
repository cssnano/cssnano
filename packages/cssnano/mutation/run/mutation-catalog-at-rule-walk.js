export const name = 'pipeline-writers: at-rule walk';
export const target = new URL('../../src/run/atRuleWalk.js', import.meta.url)
  .href;
export const test = new URL(
  '../../test/run/customProperties.test.js',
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
];
