/**
 * Builds two files from @webref/css. data/zeroUnits.json lists where dropping
 * the unit of a zero, or respelling a number, could turn an ignored
 * declaration into a valid one. data/integerOnly.json lists the properties and
 * descriptors whose bare numbers must be integers.
 * `script/acquire.js` writes them, and `pnpm test` checks that the committed
 * copies match.
 */
import {
  expectAll,
  expectNone,
  grammarsByName,
  serializeJson,
} from '../../../../util/webref/webref.js';
import { reachableProductions } from '../../../../util/webref/webrefWalk.js';
import { stripVendorPrefix } from '../../src/plugins/postcss-convert-values/lib/stripVendorPrefix.js';

// A function written out in a grammar, such as `fit-content( <length> )`. Its
// arguments say nothing about the value outside it, and have rules of their
// own. Arguments nest at most one function deep.
const INLINE_FUNCTION =
  /(?<![<\w\-])[a-z][a-z0-9\-]*\((?:[^\(\)]|\((?:[^\(\)]|\([^\(\)]*\))*\))*\)/giv;

const numericTypes = [
  'length',
  'percentage',
  'length-percentage',
  'number',
  'integer',
];

/**
 * @param {string} syntax
 * @return {string}
 */
function outsideFunctions(syntax) {
  return syntax.replaceAll(INLINE_FUNCTION, ' ');
}

/**
 * A unit can be dropped only when every numeric type the grammar reaches
 * accepts the zero with and without it.
 *
 * @param {Set<string>} types the productions a grammar reaches, with
 *   `<length-percentage>` as one type
 * @return {{numeric: boolean, length: boolean, percentage: boolean}} whether
 *   the grammar takes a number of any kind, and whether the unit of a zero
 *   length or percentage can be dropped
 */
function droppableUnits(types) {
  const either = types.has('length-percentage');
  const bare = types.has('number') || types.has('integer');
  return {
    numeric: numericTypes.some((type) => types.has(type)),
    length:
      (either || types.has('length')) && !types.has('percentage') && !bare,
    percentage:
      either && !types.has('length') && !types.has('percentage') && !bare,
  };
}

/**
 * The argument grammars of every function, whether webref defines it or a
 * grammar writes it out.
 *
 * @param {import('../../../../util/webref/webref.js').WebrefData} webref
 * @return {Map<string, string[]>} by name, without a vendor prefix
 */
function functionArgumentGrammars(webref) {
  const spellings = [...grammarsByName(webref).values()].flatMap((syntax) =>
    Array.from(syntax.matchAll(INLINE_FUNCTION), ([spelling]) => spelling)
  );
  for (const { name, syntax } of webref.functions) {
    // Alternatives of one definition are spelled out one by one.
    if (syntax && name.endsWith('()')) {
      spellings.push(
        ...Array.from(syntax.matchAll(INLINE_FUNCTION), ([match]) => match)
      );
    }
  }
  /** @type {Map<string, string[]>} */
  const grammars = new Map();
  for (const spelling of spellings) {
    const open = spelling.indexOf('(');
    const name = stripVendorPrefix(spelling.slice(0, open).toLowerCase());
    const list = grammars.get(name) ?? [];
    list.push(spelling.slice(open + 1, -1));
    grammars.set(name, list);
  }
  return grammars;
}

/**
 * @param {Set<string>} types the productions a grammar reaches
 * @return {boolean}
 */
function takesOnlyIntegers(types) {
  return types.has('integer') && !types.has('number');
}

/**
 * The descriptors whose bare numbers must be integers. webref also lists the
 * media features as descriptors of `@media`, but those are not declarations.
 *
 * @param {import('../../../../util/webref/webref.js').WebrefAtRule[]} atrules
 * @param {Map<string, string>} grammars
 * @return {string[]}
 */
function integerDescriptors(atrules, grammars) {
  return atrules
    .filter(({ name }) => name !== '@media')
    .flatMap(({ descriptors = [] }) => descriptors)
    .filter(({ syntax = '' }) =>
      takesOnlyIntegers(
        reachableProductions(grammars, outsideFunctions(syntax)).references
      )
    )
    .map(({ name }) => name);
}

/**
 * @param {{ webref: any }} inputs
 * @return {{ files: Record<string, string>, summary: string }}
 */
export function acquire({ webref }) {
  const grammars = new Map(
    [...grammarsByName(webref)].map(([name, syntax]) => [
      name,
      outsideFunctions(syntax),
    ])
  );
  const integerOnly = new Set(integerDescriptors(webref.atrules, grammars));
  // For the zero units, the alternatives of `<length-percentage>` are one type.
  const unitGrammars = new Map(grammars);
  unitGrammars.delete('length-percentage');

  /** @type {Set<string>} */
  const keepsZeroLength = new Set();
  /** @type {Set<string>} */
  const keepsZeroPercent = new Set();
  for (const { name, legacyAliasOf } of webref.properties) {
    const syntax = grammars.get(`'${legacyAliasOf ?? name}'`);
    // Nothing is known about a property webref gives no grammar for.
    if (syntax === undefined) continue;
    const droppable = droppableUnits(
      reachableProductions(unitGrammars, syntax).references
    );
    const lookupName = stripVendorPrefix(name);
    // Without a number in the grammar, a zero is invalid with or without a unit.
    if (droppable.numeric) {
      if (!droppable.length) keepsZeroLength.add(lookupName);
      if (!droppable.percentage) keepsZeroPercent.add(lookupName);
    }
    const { references } = reachableProductions(grammars, syntax);
    if (takesOnlyIntegers(references)) integerOnly.add(lookupName);
  }

  /** @type {string[]} */
  const dropsZeroLengthIn = [];
  /** @type {string[]} */
  const dropsZeroPercentIn = [];
  for (const [name, syntaxes] of functionArgumentGrammars(webref)) {
    const types = new Set(
      syntaxes.flatMap((syntax) => [
        ...reachableProductions(unitGrammars, outsideFunctions(syntax))
          .references,
      ])
    );
    const droppable = droppableUnits(types);
    if (droppable.length) dropsZeroLengthIn.push(name);
    if (droppable.percentage) dropsZeroPercentIn.push(name);
  }

  const data = {
    keepsZeroLength: [...keepsZeroLength].toSorted(),
    keepsZeroPercent: [...keepsZeroPercent].toSorted(),
    dropsZeroLengthIn: dropsZeroLengthIn.toSorted(),
    dropsZeroPercentIn: dropsZeroPercentIn.toSorted(),
  };
  const integers = [...integerOnly].toSorted();
  expectAll(integers, ['columns', 'order', 'pad', 'z-index'], 'integerOnly');
  expectNone(integers, ['flex-grow', 'font-weight', 'opacity'], 'integerOnly');
  for (const list of /** @type {const} */ ([
    'keepsZeroLength',
    'keepsZeroPercent',
  ])) {
    expectAll(data[list], ['flex-grow'], list);
    expectNone(data[list], ['margin-top', 'transform'], list);
  }
  expectAll(
    data.keepsZeroPercent,
    ['border-top-width', 'transform-origin', 'translate'],
    'keepsZeroPercent'
  );
  expectAll(data.dropsZeroPercentIn, ['translate'], 'dropsZeroPercentIn');
  expectAll(data.dropsZeroLengthIn, ['translate3d'], 'dropsZeroLengthIn');
  expectNone(data.dropsZeroLengthIn, ['scale'], 'dropsZeroLengthIn');

  return {
    files: {
      'src/plugins/postcss-convert-values/data/zeroUnits.json':
        serializeJson(data),
      'src/plugins/postcss-convert-values/data/integerOnly.json':
        serializeJson(integers),
    },
    summary:
      `${data.keepsZeroLength.length} properties keeping a zero length, ` +
      `${data.keepsZeroPercent.length} keeping a zero percentage and ` +
      `${integers.length} names taking only integers`,
  };
}
