export const name = 'kept comments';
export const target = new URL(
  '../../src/ir/takeCommentsAfter.js',
  import.meta.url
).href;
// node --test expands this glob into the three files.
export const test = new URL(
  '../../test/run/{commentedValueGuards,customProperties,keptComments}.test.js',
  import.meta.url
).href;

const source = (path) => new URL(`../../src/${path}`, import.meta.url).href;

export const mutations = [
  {
    name: 'let a stage drop a comment that must stay',
    target: source('run/declarationWalk.js'),
    find: '!keepsStayingComments(run.tokenLists, escaped, result, prop)',
    replace: 'false',
  },
  {
    name: 'leave the comments of kept text out of the value identity',
    target: source('ir/keptComments.js'),
    find: 'holdsStayingComment(tokenLists, list, prop) ||',
    replace: 'false ||',
  },
  {
    name: 'read a value without the comment that ends its hex escape',
    target: source('ir/keptComments.js'),
    find: 'holdsCommentAfterHexEscape(tokenLists, list)\n  );',
    replace: 'false\n  );',
  },
  {
    name: 'leave the comments of queried text out of the prelude identity',
    target: source('ir/tree/preludeList.js'),
    find: 'context.tokenLists.holdsQueriedText(written)',
    replace: 'false',
  },
  {
    name: 'drop the comments moved into a kept value',
    find: "(comment.before ?? '') + comment.written",
    replace: "(comment.before ?? '')",
  },
  {
    name: 'remove the comments at the end of kept text without a semicolon',
    find: 'if (next !== -1) return;',
    replace: 'return;',
  },
  {
    name: 'keep a comment after the semicolon that ends kept text',
    find: 'if (block.semicolon !== false) return;',
    replace: '',
  },
  {
    name: 'keep a comment between kept text and a nested at-rule',
    find: 'if (next !== -1) return;',
    replace: '',
  },
];
