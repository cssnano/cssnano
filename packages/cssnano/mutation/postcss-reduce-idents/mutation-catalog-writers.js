export const name = 'postcss-reduce-idents: at-rule symbol writers';
export const target = new URL(
  '../../src/plugins/postcss-reduce-idents/lib/at-rule-symbols.js',
  import.meta.url
).href;
// node --test expands this glob; a directory path would resolve to a single
// entry module instead of running every split test file.
export const test = new URL(
  '../../test/{run/symbolTableReaders,postcss-reduce-idents/keyframes,postcss-reduce-idents/counterStyle}.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'leave a renamed reference unwritten',
    find: '          writeChanged(records, context, declaration, buffer);\n',
    replace: '',
  },
  {
    name: 'write the renamed at-rule prelude without its list',
    find: '            writePrelude(context, entry, [encodedIdent(encoded)]);',
    replace: '            writePrelude(context, entry, []);',
  },
  {
    name: 'rename onto the name of a definition that keeps it',
    find: '      if (!takesKeptName(referenced, cache, seen)) {',
    replace: '      if (true) {',
  },
  {
    name: 'forget the names references spell',
    find: '            seen.add(name);\n',
    replace: '',
  },
  {
    name: 'forget the names custom properties spell',
    find: 'for (const name of custom.idents) opaque.add(name);',
    replace: '',
  },
];
