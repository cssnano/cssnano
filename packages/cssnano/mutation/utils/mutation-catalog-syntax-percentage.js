export const name = 'utils: @property syntax nesting limit';
export const target = new URL(
  '../../src/utils/syntaxPercentage.js',
  import.meta.url
).href;
export const test = new URL(
  '../../test/run/recordContexts.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'drop the bracket nesting limit',
    find: '    if (depth === MAX_NESTING_DEPTH) return undefined;\n',
    replace: '',
  },
];
