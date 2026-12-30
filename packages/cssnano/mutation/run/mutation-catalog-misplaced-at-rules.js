export const name = 'misplaced at-rules';
export const target = new URL('../../src/run/runStylesheet.js', import.meta.url)
  .href;
export const test = new URL(
  '../../test/run/misplacedAtRules.test.js',
  import.meta.url
).href;

const conditionalChain = new URL(
  '../../src/ir/tree/conditionalChain.js',
  import.meta.url
).href;
const ignoredAtRules = new URL(
  '../../src/ir/tree/ignoredAtRules.js',
  import.meta.url
).href;
const importPlacement = new URL(
  '../../src/ir/tree/importPlacement.js',
  import.meta.url
).href;
const atRuleKinds = new URL('../../src/ir/atRuleKinds.js', import.meta.url)
  .href;

export const mutations = [
  {
    name: 'treat no @else as misplaced',
    target: conditionalChain,
    find: 'if (previous === -1 || misplaced.has(previous)) return true;',
    replace: 'return false;',
  },
  {
    name: 'do not skip the comments before an @else',
    target: conditionalChain,
    find: 'previous !== -1 && records.entry(previous).kind === COMMENT',
    replace: 'false',
  },
  {
    name: 'continue the chain of a misplaced @else',
    target: conditionalChain,
    find: ' || misplaced.has(previous)',
    replace: '',
  },
  {
    name: 'let an unknown at-rule before an @else keep its kind',
    target: atRuleKinds,
    find: ' || (atRuleKind === OTHER_AT_RULE && block)',
    replace: '',
  },
  {
    name: 'never collect a misplaced @import',
    target: ignoredAtRules,
    find: 'if (verdict === IGNORED) this.misplaced.add(index);',
    replace: 'void IGNORED;',
  },
  {
    name: 'count any selector as certainly valid',
    target: importPlacement,
    find: 'this.#count(isCertainSelector(head));',
    replace: 'this.#count(true);',
  },
  {
    name: 'count a @font-face with a prelude as certainly valid',
    target: importPlacement,
    find: "((name === 'font-face' || name === 'page') &&",
    replace: "(name === 'font-face' || name === 'page' &&",
  },
  {
    name: 'ignore a stray semicolon',
    target: importPlacement,
    find: "const stray = this.#stray || (node.raws.before ?? '').includes(';');",
    replace: 'const stray = this.#stray;',
  },
  {
    name: 'ignore a @layer statement between @import rules',
    target: importPlacement,
    find: 'if (this.#imported) this.#uncertainImport = true;',
    replace: '',
  },
  {
    name: 'merge although the placement is uncertain',
    find: '    merge = undefined;\n',
    replace: '',
  },
  {
    name: 'discard empty entries although the placement is uncertain',
    find: '    discardEmpty: undefined,\n',
    replace: '',
  },
  {
    name: 'discard overridden at-rules although the placement is uncertain',
    find: '    discardOverridden: undefined,\n',
    replace: '',
  },
  {
    name: 'run the symbol transforms although the placement is uncertain',
    find: '    symbols: [],\n',
    replace: '',
  },
  {
    name: 'remove rules around a misplaced entry that stays',
    find: 'if (!remove(records, index)) keepRules = true;',
    replace: 'remove(records, index);',
  },
  {
    name: 'treat an empty @font-face as one that may count',
    target: atRuleKinds,
    find: "['font-face', ADDITIVE_DEFINITION],",
    replace: "['font-face', DEFINITION],",
  },
];
