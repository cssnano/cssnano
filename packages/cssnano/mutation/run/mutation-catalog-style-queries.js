export const name = 'run: style queries';
export const target = new URL('../../src/run/styleQueries.js', import.meta.url)
  .href;
export const test = new URL(
  '../../test/run/styleQueries.test.js',
  import.meta.url
).href;

const ranges = new URL('../../src/values/styleQueryRanges.js', import.meta.url)
  .href;

const declarationWalk = new URL(
  '../../src/run/declarationWalk.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'read custom properties outside style()',
    target: ranges,
    find: "asciiLowerCase(decoded(token)) === 'style'",
    replace: 'true',
  },
  {
    name: 'end a query at its first closing parenthesis',
    target: ranges,
    find: 'if (type === TokenType.Function || type === TokenType.OpenParen) depth++;',
    replace: 'if (end === start) depth++;',
  },
  {
    name: 'read a query to the end of the list',
    target: ranges,
    find: 'else if (type === TokenType.CloseParen) depth--;',
    replace: '',
  },
  {
    name: 'ignore the references of a queried property',
    find: 'if (declared?.has(name)) properties.add(name);',
    replace: '',
  },
  {
    name: 'keep a query of a property the stylesheet does not declare',
    find: 'if (!declared.has(name)) continue;',
    replace: "if (!name.startsWith('--')) continue;",
  },
  {
    name: 'rewrite the initial value of a registered property',
    find: "if (properties.size > 0) properties.add('initial-value');",
    replace: '',
  },
  {
    name: 'ignore the properties that @property registers',
    find: 'if (!valuesByName.has(name)) valuesByName.set(name, new Set());',
    replace: '',
  },
  {
    name: 'read only the last value of a queried property',
    find: 'if (values === undefined) {',
    replace: 'if (true) {',
  },
  {
    name: 'rewrite a queried property with every stage',
    target: declarationWalk,
    find: 'plans.stages.filter((stage) => stage.rewritesStyleQueries)',
    replace: 'plans.stages',
  },
  {
    name: 'rewrite a queried property with no stage',
    target: declarationWalk,
    find: 'plans.stages.filter((stage) => stage.rewritesStyleQueries)',
    replace: '[]',
  },
  {
    name: 'compare a queried property without decoding its name',
    target: declarationWalk,
    find: 'properties.has(propertyNameKey(prop))',
    replace: 'properties.has(prop)',
  },
  {
    name: 'rewrite a style query in a value',
    target: declarationWalk,
    find: 'lists.has(source) || ',
    replace: '',
  },
];
