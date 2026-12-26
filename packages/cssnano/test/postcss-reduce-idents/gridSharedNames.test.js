import { describe, test } from 'node:test';
import {
  processCSSFactory,
  presetEntryPlugin,
} from '../../../../util/testHelpers.js';

const { processCSS, passthroughCSS } = processCSSFactory(
  presetEntryPlugin('reduceIdents')
);

describe('Grid lines that share the name of an implicit area line', () => {
  test(
    'are not renamed while a placement names the area they form',
    passthroughCSS(
      '.g{grid-template-columns:[main-start] 1fr [main-end]}.i{grid-column:main-start/main-end}.a{grid-area:main}'
    )
  );

  test(
    'are not renamed while the template also names that area',
    passthroughCSS(
      '.g{grid-template-areas:"hero";grid-template-columns:[hero-start] 1fr}.b{grid-area:hero}.c{grid-column-start:hero-start}'
    )
  );

  test(
    'keep an area from taking their base name, so nothing is renamed',
    passthroughCSS(
      '.g{grid-template-areas:"foo a";grid-template-columns:[a-start] 1fr 1fr}.p{grid-area:foo}.q{grid-area:a}'
    )
  );

  test(
    'free their base name when they are renamed themselves',
    processCSS(
      '.g{grid-template-columns:[a-start] 1fr [a-end]}.p{grid-column:a-start/a-end}',
      '.g{grid-template-columns:[a] 1fr [b]}.p{grid-column:a/b}'
    )
  );
});

describe('Grid names in custom properties', () => {
  test(
    'are not renamed or taken while a custom property spells one as an identifier',
    passthroughCSS(
      '.g{grid-template-areas:"foo"}.p{grid-area:foo}.q{--p:a;grid-area:var(--p)}'
    )
  );

  test(
    'are not renamed while a custom property template string spells one',
    passthroughCSS(
      '.g{grid-template-areas:"foo"}.p{grid-area:foo}.q{--areas:"foo bar"}'
    )
  );
});
