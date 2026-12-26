/**
 * Builds data/zeroUnits.json from @webref/css: the properties where dropping
 * the unit of a zero would turn an ignored declaration into a valid one, and
 * the ones where shortening `1.0` to `1` would.
 * `script/acquire.js` writes it, and `pnpm test` checks that the committed
 * copy matches.
 */
import {
  expectAll,
  expectNone,
  grammarsByName,
  serializeJson,
} from '../../../../util/webref/webref.js';
import { reachableProductions } from '../../../../util/webref/webrefWalk.js';
import { stripVendorPrefix } from '../../src/plugins/postcss-convert-values/lib/findReplacements.js';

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
 * @param {Set<string>} types the productions a property's grammar reaches
 * @return {boolean} whether every number without a unit must be an <integer>;
 *   a length also takes a unitless zero, which may be written `0.0`
 */
function takesOnlyIntegers(types) {
  return (
    types.has('integer') &&
    !types.has('number') &&
    !types.has('length') &&
    !types.has('length-percentage')
  );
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
  const integerOnly = new Set();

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
    integerOnly: [...integerOnly].toSorted(),
  };
  for (const list of /** @type {const} */ ([
    'keepsZeroLength',
    'keepsZeroPercent',
  ])) {
    expectAll(data[list], ['flex-grow'], list);
    expectNone(data[list], ['margin-top', 'transform'], list);
  }
  expectAll(data.keepsZeroPercent, ['border-top-width'], 'keepsZeroPercent');
  expectAll(data.integerOnly, ['order', 'z-index'], 'integerOnly');
  expectNone(
    data.integerOnly,
    ['columns', 'flex-grow', 'font-weight', 'opacity', 'tab-size'],
    'integerOnly'
  );

  return {
    files: {
      'src/plugins/postcss-convert-values/data/zeroUnits.json':
        serializeJson(data),
    },
    summary:
      `${data.keepsZeroLength.length} properties keeping a zero length, ` +
      `${data.keepsZeroPercent.length} keeping a zero percentage and ` +
      `${data.integerOnly.length} taking only integers`,
  };
}
