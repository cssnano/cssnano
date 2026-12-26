export const name = 'merge-cache';

/**
 * @param {string} module
 * @return {string}
 */
function irSource(module) {
  return new URL(`../../../src/ir/${module}`, import.meta.url).href;
}

export const target = irSource('declarationCache.js');
// node --test expands this glob; a directory path would resolve to a single
// entry module instead of running every split test file.
export const test = new URL(
  '../../../test/{merge/{appendDeclarations.test,backwardHandoff.test,canonicalizeBlock.test,driver.test,enclosingBlockRevisit.test,firstRoundRecords.test,leftoverNodes.test,longhandReaders.test,longhandRound.test,rootWhitespaceHandoff.test,roundDocumentOrder.test,runState.test,secondRoundClosure.test,secondRoundRecords.test,selectorSpelling.test,selectorWriters.test,sharedDeclarationOrder.test,sourceRetention.test,transformTargets.test}.js,merge/rules/*.js,{postcss-normalize-whitespace/normalizeRaws,postcss-normalize-charset/charset,postcss-discard-empty/discardRecords,postcss-unique-selectors/uniqueSelectors}.test.js,ir/*.js,ir/tree/*.js,run/{runContext,runDriver,selectorVerdicts}.test.js}',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'the second round skips a block only on isTouched',
    target: new URL(
      '../../../src/merge/longhand/canonicalize.js',
      import.meta.url
    ).href,
    find: '      !records.declarationStamps.isTouched(index) &&\n      !records.links.isEdited(index)\n',
    replace: '      !records.declarationStamps.isTouched(index)\n',
  },
  {
    name: 'a link stamps no container',
    target: irSource('blockRecords.js'),
    find: '    this.#links.linkBefore(sibling, index);\n    this.#touchDeclaration(block, index);\n',
    replace: '    this.#links.linkBefore(sibling, index);\n',
  },
  {
    name: 'an append stamps no container',
    target: irSource('blockRecords.js'),
    find: '    this.#links.linkLast(block, index);\n    this.#touchDeclaration(block, index);\n',
    replace: '    this.#links.linkLast(block, index);\n',
  },
  {
    name: 'a read treats a stale entry as fresh',
    target: irSource('declarationCache.js'),
    find: '    if (this.#builtAt[index] !== stamp) {',
    replace: '    if (this.#builtAt[index] === -1) {',
  },
  {
    name: 'a rebuild leaves the build stamp',
    target: irSource('declarationCache.js'),
    find: '      this.#builtAt[index] = stamp;\n',
    replace: '',
  },
  {
    name: 'the append extends a stale entry',
    target: irSource('declarationCache.js'),
    find: '    if (this.#builtAt[index] !== before) return;\n',
    replace: '',
  },
  {
    name: 'a link before the last child appends in place',
    target: irSource('blockRecords.js'),
    find: '    if (this.#links.nextSibling(/** @type {ArenaIndex} */ (index)) !== -1) {\n      return;\n    }\n',
    replace: '',
  },
  {
    name: 'the append leaves `kept`',
    target: irSource('declarationCache.js'),
    find: '    /** @type {ArenaIndex[]} */ (entry.kept).push(\n      /** @type {ArenaIndex} */ (declaration.index)\n    );\n',
    replace: '',
  },
  {
    name: 'the append leaves the writes',
    target: irSource('declarationCache.js'),
    find: '    else entry.writes?.record(declaration.keys, entry.kept.length - 1);\n',
    replace: '',
  },
  {
    name: 'the append leaves the effects',
    target: irSource('declarationCache.js'),
    find: 'if (entry.effects) entry.effects.add(this.#tokenLists, declaration);',
    replace: 'if (entry.effects) void declaration;',
  },
  {
    name: 'a rebuild keeps the writes',
    target: irSource('declarationCache.js'),
    find: '        writes: undefined,\n',
    replace: '        writes: this.#entries[index]?.writes,\n',
  },
  {
    name: 'a fresh read leaves the writes undefined',
    target: irSource('declarationCache.js'),
    find: '      entry.writes = writesOfKept(records, entry.kept);\n',
    replace: '      writesOfKept(records, entry.kept);\n',
  },
  {
    name: 'a detach that leaves the stamp of the container it leaves',
    target: irSource('blockRecords.js'),
    find: '    this.#links.unlink(index);\n    this.#touchDeclaration(block, index);\n',
    replace: '    this.#links.unlink(index);\n',
  },
  {
    name: 'a comment that joins or leaves a chain stamps its container',
    target: irSource('blockRecords.js'),
    find: '    if (container !== -1 && this.#entries[index]?.kind === DECLARATION) {\n',
    replace: '    if (container !== -1) {\n',
  },
];
