export const name = 'minify-params: unit case';
export const target = new URL(
  '../../src/plugins/postcss-minify-params/lib/media.js',
  import.meta.url
).href;
export const test = new URL(
  '../../test/postcss-minify-params/unitCase.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'lowercase an unknown unit',
    find: ' || !knownUnits.has(lowerUnit)',
    replace: '',
  },
  {
    name: 'lowercase an escaped unit',
    find: "  const text = token[1];\n  if (text.includes('\\\\')) return;\n",
    replace: '  const text = token[1];\n',
  },
  {
    name: 'keep the names of a nested condition',
    find: 'if (input[i][0] === TokenType.OpenParen) {',
    replace:
      'if (input[i][0] === TokenType.OpenParen && input[i - 1]?.[0] !== TokenType.OpenParen) {',
  },
];
