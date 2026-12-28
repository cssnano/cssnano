export const name = 'merge-longhand: component spacing';
export const target = new URL(
  '../../../src/merge/longhand/writeComponents.js',
  import.meta.url
).href;
export const test = new URL(
  '../../../test/merge/longhand/writeComponents.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'leave an open hex escape in a list to take in the separating space',
    find: 'separatorAfter(texts[index - 1]) + texts[index]',
    replace: "' ' + texts[index]",
  },
];
