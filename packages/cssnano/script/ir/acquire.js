/**
 * Builds src/ir/data/properties.json and the property groups the tests use as
 * a reference from @webref/css. The property table covers everything that the
 * freshly built longhands.json lists, and may hold more. `script/acquire.js`
 * writes them, and `pnpm test` checks that the committed copies match.
 */
import {
  correctProperties,
  referencedLonghands,
} from './lib/webrefCorrections.js';
import {
  buildProperties,
  buildPropertyGroups,
  longhandsSetBy,
  serializeProperties,
  serializePropertyGroups,
  validate,
  validateProperties,
} from './lib/webrefProperties.js';

/**
 * @param {{ webref: any, longhands: { shorthands: Record<string, {longhands: string[], resets: string[]}> } }} inputs
 * @return {{ files: Record<string, string>, summary: string }}
 */
export function acquire({ webref, longhands }) {
  const properties = correctProperties(webref.properties);

  const entries = buildProperties(properties);
  validateProperties(entries, {
    shorthands: Object.keys(longhands.shorthands),
    setsLonghands: longhandsSetBy(longhands.shorthands),
  });
  const groups = buildPropertyGroups(properties);
  validate(groups);
  const derived = Array.from(
    referencedLonghands(webref.properties),
    ([shorthand, names]) => `${shorthand} (${names.join(', ')})`
  );

  return {
    files: {
      'src/ir/data/properties.json': serializeProperties(entries),
      'script/ir/lib/propertyGroups.json': serializePropertyGroups(groups),
    },
    summary: `${Object.keys(entries).length} properties; longhands derived from grammar: ${derived.join(', ')}`,
  };
}
