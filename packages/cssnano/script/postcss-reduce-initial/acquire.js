/**
 * Builds fromInitial.json and toInitial.json from mdn-data. `script/acquire.js`
 * writes them, and `pnpm test` checks that the committed copies match.
 */
import data from 'mdn-data';
import { serializeJson } from '../../../../util/webref/webref.js';

import { reduceInitial, validate } from './lib/mdnCssProps.js';

/**
 * @return {{ files: Record<string, string>, summary: string }}
 */
export function acquire() {
  const grouped = reduceInitial(data.css.properties);
  applyKnownCorrections(grouped);

  if (!validate(grouped)) {
    throw new Error('the initial values from mdn-data failed validation');
  }

  return {
    files: {
      'src/plugins/postcss-reduce-initial/data/fromInitial.json': serializeJson(
        grouped['fromInitial']
      ),
      'src/plugins/postcss-reduce-initial/data/toInitial.json': serializeJson(
        grouped['toInitial']
      ),
    },
    summary:
      `${Object.keys(grouped['fromInitial']).length} initial values to keywords and ` +
      `${Object.keys(grouped['toInitial']).length} keywords to initial values`,
  };
}

function applyKnownCorrections(groupedData) {
  // MDN describes this prefixed property as having an initial value of `none`,
  // but browsers do not consistently support that value yet.
  delete groupedData.fromInitial['-webkit-line-clamp'];

  // CSS UI 4 changed the initial value to `auto`, but no browser parses that
  // keyword yet.
  delete groupedData.fromInitial['outline-color'];

  // CSS Text Decoration 4 changed the initial value to `auto`, which only
  // Firefox parses.
  delete groupedData.fromInitial['text-emphasis-position'];

  // CSS Text 4 has `normal` as the initial value, but every browser starts
  // from `no-autospace`: https://github.com/w3c/csswg-drafts/issues/12386
  delete groupedData.fromInitial['text-autospace'];

  // CSS Overflow 3 has `visible`, which is not shorter than `initial`.
  delete groupedData.fromInitial['overflow-block'];
  delete groupedData.fromInitial['overflow-inline'];

  // Aliases of `column-gap` and `row-gap`, which start from `normal`. Browsers
  // that predate the alias start from `0` and do not parse `normal`.
  delete groupedData.fromInitial['grid-column-gap'];
  delete groupedData.fromInitial['grid-row-gap'];

  // CSS Animations 2 has `auto`, which older browsers do not parse. With `0s`,
  // a scroll-driven animation does not run.
  delete groupedData.fromInitial['animation-duration'];

  // MDN has the initial value of the `@counter-style` descriptor. The property
  // has no `auto` value.
  delete groupedData.fromInitial['speak-as'];

  // CSS Sizing 3 defines these together with `min-width` and `min-height`. A
  // flex item with `0` can become smaller than its content.
  groupedData.fromInitial['min-block-size'] = 'auto';
  groupedData.fromInitial['min-inline-size'] = 'auto';

  // CSS Fonts 4 has `auto`, like the other `font-synthesis` longhands.
  groupedData.fromInitial['font-synthesis-position'] = 'auto';

  // Some browsers do not parse these initial values, so `initial` would apply
  // where the declaration was dropped.
  delete groupedData.toInitial['font-synthesis'];
  delete groupedData.toInitial['ruby-position'];

  // Keep the shorthand entry until all supported browsers expose its
  // individual logical longhands consistently.
  groupedData.toInitial['border-block-color'] = 'currentcolor';

  // The specification and Firefox start from `baseline`, Chromium from `auto`.
  delete groupedData.toInitial['alignment-baseline'];

  // MDN lists this SVG property, but the value is not reliably supported by
  // the browser versions covered by this plugin.
  delete groupedData.toInitial['color-interpolation-filters'];

  groupedData.toInitial = Object.fromEntries(
    Object.entries(groupedData.toInitial).toSorted(([a], [b]) =>
      a.localeCompare(b)
    )
  );
}
