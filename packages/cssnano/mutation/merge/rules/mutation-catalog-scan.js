export const name = 'merge-scan';

/**
 * @param {string} module
 * @return {string}
 */
function source(module) {
  return new URL(`../../../src/merge/rules/${module}`, import.meta.url).href;
}

export const target = source('scan.js');
export const test = new URL(
  '../../../test/merge/rules/pairScanOrder.test.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'an empty rule of one selector outranks what a pair shares',
    target: source('scan.js'),
    find: 'joinBenefit(records, second, third) >',
    replace: 'joinBenefit(records, second, third) >=',
  },
  {
    name: 'a pair of one selector counts as tied though no rollback refused it',
    target: source('scan.js'),
    find: 'this.tiedPairs.get(first) === second',
    replace: 'true',
  },
  {
    name: 'a tie outlives the rewrite that ends it',
    target: source('scan.js'),
    find: '    if (placement || moved) this.tiedPairs.clear();\n',
    replace: '',
  },
  {
    name: 'a join of one selector weighs none of the declarations it added',
    target: source('pairReach.js'),
    find: 'let at = grownFrom;',
    replace: 'let at = own.kept.length;',
  },
  {
    name: 'a join of one selector lets no group run on into the next rule',
    target: source('pairReach.js'),
    find: '      collectKeys(records, kept, own.keySet, scratch);\n',
    replace: '',
  },
];
