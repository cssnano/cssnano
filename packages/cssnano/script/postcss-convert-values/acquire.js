/**
 * Builds two files from @webref/css. data/zeroUnits.json lists the properties
 * where dropping the unit of a zero would turn an ignored declaration into a
 * valid one. data/integerOnly.json lists the properties and descriptors whose
 * bare numbers must be integers.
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
// arguments say nothing about the value outside it, and the plugin handles
// functions separately. Arguments nest at most one function deep.
const INLINE_FUNCTION =
  /(?<![<\w\-])[a-z\-]+\((?:[^\(\)]|\((?:[^\(\)]|\([^\(\)]*\))*\))*\)/giv;

/**
 * @param {string} syntax
 * @return {string}
 */
function outsideFunctions(syntax) {
  return syntax.replaceAll(INLINE_FUNCTION, ' ');
}

/**
 * @param {Set<string>} types the productions a property's grammar reaches
 * @return {{length: boolean, percentage: boolean}} whether dropping the unit
 *   of a zero length or percentage must be prevented
 */
function keptUnits(types) {
  const both = types.has('length-percentage');
  const length = both || types.has('length');
  const percentage = both || types.has('percentage');
  const number = types.has('number') || types.has('integer');
  return {
    length: !length && (number || percentage),
    percentage: !percentage && (length || number),
  };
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
  /** @type {Set<string>} */
  const keepsZeroLength = new Set();
  /** @type {Set<string>} */
  const keepsZeroPercent = new Set();
  /** @type {Set<string>} */
  const integerOnly = new Set(integerDescriptors(webref.atrules, grammars));

  for (const { name, legacyAliasOf } of webref.properties) {
    const { references } = reachableProductions(
      grammars,
      grammars.get(`'${legacyAliasOf ?? name}'`)
    );
    const kept = keptUnits(references);
    const lookupName = stripVendorPrefix(name);
    if (kept.length) keepsZeroLength.add(lookupName);
    if (kept.percentage) keepsZeroPercent.add(lookupName);
    if (takesOnlyIntegers(references)) integerOnly.add(lookupName);
  }

  const data = {
    keepsZeroLength: [...keepsZeroLength].toSorted(),
    keepsZeroPercent: [...keepsZeroPercent].toSorted(),
  };
  const integers = [...integerOnly].toSorted();
  expectAll(integers, ['columns', 'order', 'pad', 'z-index'], 'integerOnly');
  expectNone(integers, ['flex-grow', 'font-weight', 'opacity'], 'integerOnly');
  for (const [list, names] of Object.entries(data)) {
    expectAll(names, ['flex-grow'], list);
    expectNone(names, ['margin-top', 'transform'], list);
  }
  expectAll(data.keepsZeroPercent, ['border-top-width'], 'keepsZeroPercent');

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
