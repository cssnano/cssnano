export const name = 'ir: nesting limit';
export const target = new URL(
  '../../../src/ir/tree/buildRecords.js',
  import.meta.url
).href;
export const test = new URL(
  '../../../test/ir/tree/nestingDepth.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'drop the nesting limit',
    find: 'if (this.depth > MAX_NESTING_DEPTH) {',
    replace: 'if (false) {',
  },
  {
    name: 'never return from a nesting level',
    find: '    this.depth--;',
    replace: '',
  },
];
