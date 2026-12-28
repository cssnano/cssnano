export const name = 'normalize-names: property names';
export const target = new URL(
  '../../src/run/declarationWalk.js',
  import.meta.url
).href;
export const test = new URL(
  '../../test/run/normalizeNames.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'rename a property when the option is off',
    find: 'name: normalizeNames ? lowercasedName(property) : property',
    replace: 'name: lowercasedName(property)',
  },
  {
    name: 'lowercase function names when the option is off',
    find: 'normalizeNames && !isCustom',
    replace: '!isCustom',
  },
  {
    name: 'lowercase function names in a custom property',
    find: 'normalizeNames && !isCustom',
    replace: 'normalizeNames',
  },
  {
    name: 'rename a star hack',
    find: "before?.endsWith('*') || ",
    replace: '',
  },
  {
    name: 'rename an underscore hack',
    find: " || before?.endsWith('_')",
    replace: '',
  },
  {
    name: 'rename a font feature value',
    find: 'fontFeatureValueBlocks.has(block.name)',
    replace: 'false',
  },
];
