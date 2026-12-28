export const name = 'convert-values: unit case';
export const target = new URL(
  '../../src/plugins/postcss-convert-values/lib/findReplacements.js',
  import.meta.url
).href;
export const test = new URL(
  '../../test/postcss-convert-values/unitCase.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'lowercase the unit of a custom value',
    find: "if (isCustomValue || raw.includes('\\\\')) return undefined;",
    replace: "if (raw.includes('\\\\')) return undefined;",
  },
  {
    name: 'lowercase an unknown unit',
    find: "if (unit !== '' && unit !== '%' && !knownUnits.has(lower)) return undefined;",
    replace: '',
  },
  {
    name: 'keep the unit case of a shortened number',
    find: 'flags.isCustomValue ? source.unit : lowerCasedUnit',
    replace: 'source.unit',
  },
];
