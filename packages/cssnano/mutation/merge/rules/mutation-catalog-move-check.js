export const name = 'merge-move-check';

/**
 * @param {string} module
 * @return {string}
 */
function source(module) {
  return new URL(`../../../src/merge/rules/${module}`, import.meta.url).href;
}

// The check that a block may move past its siblings: it reads each declaration
// under the element keys of its own rule, and ranks a barrier above a reorder
// above a conflict. The rules' own tests must catch every fault.
export const target = source('lastWriteIndex.js');
export const test = new URL('../../../test/merge/rules/*.js', import.meta.url)
  .href;

export const mutations = [
  {
    name: 'a move check carries a barrier inside the moved block past it',
    target: source('lastWriteIndex.js'),
    find: '    if (crossing === BARRIER) return MOVE_BARRIER;',
    replace: '    if (crossing === BARRIER) return worst;',
  },
  {
    name: 'a move check ignores a barrier between the blocks',
    target: source('lastWriteIndex.js'),
    find: '    const worst = this.#lastBarrier > position ? MOVE_CONFLICT : MOVE_FREE;',
    replace: '    const worst = MOVE_FREE;',
  },
  {
    name: 'a conflict found first hides a reorder of the moved block',
    target: source('lastWriteIndex.js'),
    find: '      return reorders ? Math.max(worst, MOVE_REORDER) : worst;',
    replace:
      '      return reorders && worst === MOVE_FREE ? MOVE_REORDER : worst;',
  },
  {
    name: 'a conflict found later hides a reorder of the moved block',
    target: source('lastWriteIndex.js'),
    find: '    if (worst !== MOVE_FREE) return worst;\n',
    replace: '',
  },
  {
    name: 'a move check counts the declarations of a rule under the keys of its parent',
    target: source('lastWriteIndex.js'),
    find: '        outcome = this.#walkDeclaration(declaration, position, own, outcome);',
    replace:
      '        outcome = this.#walkDeclaration(declaration, position, keys, outcome);',
  },
  {
    name: 'a move check counts a group nested in a rule under the keys of its parent',
    target: source('lastWriteIndex.js'),
    find: '        return this.#walkBlock(records, entry.index, position, own, worst);',
    replace:
      '        return this.#walkBlock(records, entry.index, position, keys, worst);',
  },
];
