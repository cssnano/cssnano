export const name = 'normalize-names: function names';
export const target = new URL('../../src/run/functionNames.js', import.meta.url)
  .href;
export const test = new URL(
  '../../test/run/normalizeNames.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'lowercase a name after a dot',
    find: "previous[1] === '.'",
    replace: 'false',
  },
  {
    name: 'lowercase inside expression()',
    find: "=== 'expression'",
    replace: '=== null',
  },
  {
    name: 'leave the name of an unquoted URL',
    find: ' && type !== TokenType.URL',
    replace: '',
  },
];
