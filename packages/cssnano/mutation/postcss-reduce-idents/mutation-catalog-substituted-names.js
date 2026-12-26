export const name = 'postcss-reduce-idents: substituted names';
export const target = new URL(
  '../../src/plugins/postcss-reduce-idents/lib/custom-properties.js',
  import.meta.url
).href;
export const test = new URL(
  '../../test/postcss-reduce-idents/keyframes.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'forget the names a function result spells',
    find: "  if (descriptor === 'result') return true;\n",
    replace: '',
  },
  {
    name: 'forget the names parameter defaults and arguments spell',
    find: '    addSpelledNames(preludeListOf(tokenLists, atRuleAt(records, index)), names);\n',
    replace: '',
  },
];
