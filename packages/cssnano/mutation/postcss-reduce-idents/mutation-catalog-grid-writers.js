export const name = 'postcss-reduce-idents: grid-template symbol writers';
export const target = new URL(
  '../../src/plugins/postcss-reduce-idents/lib/grid-template.js',
  import.meta.url
).href;
// node --test expands this glob; a directory path would resolve to a single
// entry module instead of running every split test file.
export const test = new URL(
  '../../test/{run/symbolTableReaders,postcss-reduce-idents/gridTemplateAreas,postcss-reduce-idents/gridTemplateLines,postcss-reduce-idents/gridSharedNames}.test.js',
  import.meta.url
).href;

// Each write line repeats, so each find takes the line before it too.
export const mutations = [
  {
    name: 'leave a renamed placement unwritten',
    find: '          writeChanged(records, context, declaration, buffer);\n        }\n      }\n',
    replace: '        }\n      }\n',
  },
  {
    name: 'leave a renamed template unwritten',
    find: '        writeChanged(records, context, declaration, buffer);\n      }\n\n      defSites',
    replace: '      }\n\n      defSites',
  },
  {
    name: 'rename onto a grid name that stays',
    find: 'if (takesKeptName(liveSymbols, symbolTable, seen)) {',
    replace: 'if (false) {',
  },
  {
    name: 'leave the area of a seen implicit line free to take',
    find: '      addImplicitAreas(seen, liveSymbols);\n',
    replace: '',
  },
  {
    name: 'reserve the area of a line that is renamed',
    find: 'renamed.has(name) ? undefined : implicitAreaName(name)',
    replace: 'implicitAreaName(name)',
  },
  {
    name: 'split an explicit line from the implicit area lines',
    find: '      keepSharedLines(lineNames, areas, placed, opaque);\n',
    replace: '',
  },
  {
    name: 'forget the words custom property strings spell',
    find: 'for (const word of stringWords(text)) opaque.add(word);',
    replace: '',
  },
];
