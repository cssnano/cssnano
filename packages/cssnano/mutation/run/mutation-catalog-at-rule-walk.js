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
    name: 'normalize the whitespace of a queried prelude that loses a comment',
    find: 'run.tokenLists.holdsQueriedText(source)',
    replace: 'false',
  },
];
