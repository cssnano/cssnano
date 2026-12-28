export const name = 'normalize-names: at-rule names';
export const target = new URL(
  '../../../src/ir/tree/writeBack.js',
  import.meta.url
).href;
export const test = new URL(
  '../../../test/run/normalizeNames.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'rename an at-rule with an escaped name',
    find: "    !(node.raws.afterName === '' && node.params.startsWith('\\\\'))\n",
    replace: '    true\n',
  },
];
