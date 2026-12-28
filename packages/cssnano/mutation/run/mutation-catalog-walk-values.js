export const name = 'pipeline-writers: host walk values';
export const target = new URL(
  '../../src/run/declarationWalk.js',
  import.meta.url
).href;
// node --test expands this glob; a directory path would resolve to a single
// entry module instead of running every split test file.
export const test = new URL(
  '../../test/run/walkWriters.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'tokenize a declaration comment-free value in the default mode',
    find: 'run.valueIds.idOf(run.tokenLists, mode, cleaned)',
    replace: 'run.valueIds.idOf(run.tokenLists, undefined, cleaned)',
  },
  {
    name: 'fold a value that a style query compares',
    find: 'entry.plan === null || run.tokenLists.holdsQueriedText(escaped)',
    replace: 'entry.plan === null',
  },
  {
    name: 'remove comments from a value that a browser compares as text',
    find: 'if (isKeptText(run, source, prop)) {',
    replace: 'if (false) {',
  },
  {
    name: 'leave the comments of kept text out of the value identity',
    find: '(declarationAt(records, index).valueList !== result &&\n      isKeptText(run, result, prop))',
    replace: 'false',
  },
];
