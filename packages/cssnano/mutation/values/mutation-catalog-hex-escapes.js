export const name = 'values-hex-escapes: reordered components';
export const target = new URL(
  '../../src/plugins/postcss-ordered-values/lib/tokenize.js',
  import.meta.url
).href;
export const test = new URL(
  '../../test/postcss-ordered-values/*.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'leave an open hex escape to take in the separating space',
    find: 'separator[0] === TokenType.Whitespace && endsInHexEscape(last)',
    replace: 'false',
  },
];
