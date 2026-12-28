export const name = 'write-back: declarations';
export const target = new URL(
  '../../../src/ir/tree/writeBack.js',
  import.meta.url
).href;
export const test = new URL(
  '../../../test/ir/tree/declarationWriteBack.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'keep the written name of a declaration',
    find: 'if (node.prop !== record.prop) node.prop = record.prop;',
    replace: '',
  },
  {
    name: 'drop the raw value of a renamed declaration',
    find: 'if (!record.marked) return;',
    replace: '',
  },
];
