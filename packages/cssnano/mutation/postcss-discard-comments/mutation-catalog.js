export const name = 'postcss-discard-comments';
export const target = new URL(
  '../../src/plugins/postcss-discard-comments/index.js',
  import.meta.url
).href;
export const test = new URL(
  '../../test/postcss-discard-comments/*.test.js',
  import.meta.url
).href;

const keptComments = new URL('../../src/ir/keptComments.js', import.meta.url)
  .href;

const replaceComments = new URL(
  '../../src/run/comments/replaceComments.js',
  import.meta.url
).href;

const walk = new URL('../../src/run/walkDown.js', import.meta.url).href;

const ruleWalk = new URL('../../src/run/ruleWalk.js', import.meta.url).href;

const declarationWalk = new URL(
  '../../src/run/declarationWalk.js',
  import.meta.url
).href;

const atRuleWalk = new URL('../../src/run/atRuleWalk.js', import.meta.url).href;

export const mutations = [
  {
    name: 'preserve removable comments in text',
    target: replaceComments,
    find: 'canRemove(commentContents(raw))) {\n      removed = true;',
    replace: 'false) {\n      removed = true;',
  },
  {
    name: 'fuse tokens across a removed comment',
    target: replaceComments,
    find: 'joinsIntoDifferentTokens(before, after, mode)',
    replace: 'false',
  },
  {
    name: 'leave no space between the components of a value',
    target: replaceComments,
    find: 'spaceSeparates &&\n    !noSpaceAfter',
    replace: 'false &&\n    !noSpaceAfter',
  },
  {
    name: 'add a space where whitespace changes the meaning',
    target: replaceComments,
    find: 'spaceSeparates &&\n    !noSpaceAfter',
    replace: '!noSpaceAfter',
  },
  {
    name: 'add a space beside a delimiter',
    target: replaceComments,
    find: 'const noSpaceBeside = [\n  TokenType.Delim,',
    replace: 'const noSpaceBeside = [',
  },
  {
    name: 'add a space inside a selector() of a value',
    target: declarationWalk,
    find: '!holdsSelector(tokens)',
    replace: 'true',
  },
  {
    name: 'add a space inside the prelude of @import',
    target: atRuleWalk,
    find: "new Set(['media', 'container'])",
    replace: "new Set(['media', 'container', 'import'])",
  },
  {
    name: 'keep all the whitespace around a removed comment',
    target: replaceComments,
    find: 'firstWhitespace ||\n        separatorBetween(',
    replace: 'gap ||\n        separatorBetween(',
  },
  {
    name: 'let a hex escape take in the whitespace a removed comment kept apart',
    target: replaceComments,
    find: "result += ' ';\n      }\n      result += separator;",
    replace: '}\n      result += separator;',
  },
  {
    name: 'keep an unclosed comment in kept text',
    target: replaceComments,
    find: 'return tokensText(tokens.slice(0, -1));',
    replace: 'return undefined;',
  },
  {
    name: 'read `/*/` as a closed comment',
    target: keptComments,
    find: 'raw.length < 4 || ',
    replace: '',
  },
  {
    name: 'preserve removable comment nodes',
    target: walk,
    find: 'if (!comments.canRemove(text)) return;',
    replace: 'if (!comments.canRemove(text) || true) return;',
  },
  {
    name: 'skip declaration comment processing',
    target: declarationWalk,
    find: 'id = commentFreeIdOf(run, source, prop, comments);',
    replace: 'id = source;',
  },
  {
    name: 'skip selector comment processing',
    target: ruleWalk,
    find: 'if (comments !== null) id = commentFreeSelectorIdOf(run, source, comments);',
    replace: 'if (comments !== null) id = source;',
  },
  {
    name: 'skip at-rule comment processing',
    target: atRuleWalk,
    find: 'id = commentFreeIdOf(run, source, record.name, comments);',
    replace: 'id = source;',
  },
  {
    name: 'skip important comment processing',
    target: declarationWalk,
    find: "if (spelling === null || !spelling.includes('/*')) return;",
    replace: 'return;',
  },
];
