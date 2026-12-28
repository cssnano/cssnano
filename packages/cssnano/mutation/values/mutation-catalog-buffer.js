export const name = 'values-value-buffer';
export const target = new URL(
  '../../src/values/valueBuffer.js',
  import.meta.url
).href;
export const test = new URL(
  '../../test/values/valueBuffer.test.js',
  import.meta.url
).href;

const splice = new URL('../../src/values/spliceRanges.js', import.meta.url)
  .href;

export const mutations = [
  {
    name: 'write the edit into the list tokens() returned earlier',
    find: 'this.replaceAll(spliceRanges(this.tokens(), edits));',
    replace:
      'const own = this.tokens(); const next = spliceRanges(own, edits); own.length = 0; own.push(...next); this.replaceAll(own);',
  },
  {
    name: 'leave a replacement joined to the token before it',
    target: splice,
    find: 'pushApart(next, replacement[0]);',
    replace: 'next.push(replacement[0]);',
  },
  {
    name: 'leave a replacement joined to the token after it',
    target: splice,
    find: 'edited = true;',
    replace: '',
  },
];
