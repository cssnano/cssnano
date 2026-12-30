export const name = 'merge-longhand: list-style family';
export const target = new URL(
  '../../../src/merge/longhand/decl/listStyleForms.js',
  import.meta.url
).href;
export const test = new URL(
  '../../../test/merge/longhand/*.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'write none for an all-initial value, which sets the type to none',
    find: "  return nonInitialText(values, listStyleInitials, 'disc');",
    replace: '  return nonInitialText(values, listStyleInitials);',
  },
  {
    name: 'omit a none type, which leaves the type at disc',
    find: "const listStyleInitials = ['disc', 'outside', 'none'];",
    replace: "const listStyleInitials = ['none', 'outside', 'none'];",
  },
  {
    name: 'accept inside as a counter-style name',
    find: "const reservedTypes = new Set(['inside', 'outside', 'auto', 'default']);",
    replace: "const reservedTypes = new Set(['outside', 'auto', 'default']);",
  },
  {
    name: 'accept an identifier image other than none',
    find: "  (text, tokens) => asciiLowerCase(text) === 'none' || startsWithUrl(tokens)",
    replace: '  () => true',
  },
];
