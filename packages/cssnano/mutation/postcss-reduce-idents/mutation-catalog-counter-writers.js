export const name = 'postcss-reduce-idents: counter symbol writers';
export const target = new URL(
  '../../src/plugins/postcss-reduce-idents/lib/counter.js',
  import.meta.url
).href;
// node --test expands this glob; a directory path would resolve to a single
// entry module instead of running every split test file.
export const test = new URL(
  '../../test/{run/symbolTableReaders,postcss-reduce-idents/counter}.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'leave a renamed use unwritten',
    find: '          writeChanged(records, context, declaration, buffer);\n        }\n        for',
    replace: '        }\n        for',
  },
  {
    name: 'leave a renamed definition unwritten',
    find: '          writeChanged(records, context, declaration, buffer);\n        }\n      }\n',
    replace: '        }\n      }\n',
  },
  {
    name: 'rename onto a counter name that stays',
    find: '!takesKeptName(liveSymbols, symbolTable, seen)',
    replace: 'true',
  },
  {
    name: 'forget the names uses spell',
    find: '            seen.add(name);\n',
    replace: '',
  },
  {
    name: 'forget the names custom properties spell',
    find: 'new Set(custom.idents)',
    replace: 'new Set()',
  },
];
