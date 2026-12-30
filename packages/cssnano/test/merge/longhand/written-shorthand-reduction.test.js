import { describe, test } from 'node:test';
import {
  processCSSFactory,
  withTargets,
} from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeLonghand']);

const { passthroughCSS, processCSS } = processCSSFactory([
  plugin(withTargets('chrome 120, firefox 120, safari 17')),
]);

describe('written shorthand reduction', () => {
  for (const [input, expected] of [
    ['flex-flow:row wrap', 'flex-flow:wrap'],
    ['flex-flow:column nowrap', 'flex-flow:column'],
    ['flex-flow:row nowrap', 'flex-flow:row'],
    ['FLEX-FLOW:ROW WRAP', 'FLEX-FLOW:WRAP'],
    ['list-style:disc outside', 'list-style:disc'],
    ['list-style:circle outside none', 'list-style:circle'],
    ['list-style:none outside', 'list-style:none'],
    ['outline:medium solid red', 'outline:solid red'],
    ['column-rule:medium solid currentcolor', 'column-rule:solid'],
    ['row-rule:1px none red', 'row-rule:1px red'],
    ['text-emphasis:sesame currentcolor', 'text-emphasis:sesame'],
    ['border-block-start:medium solid red', 'border-block-start:solid red'],
    ['border-inline-end:1px none', 'border-inline-end:1px'],
  ]) {
    test(`shortens ${input}`, processCSS(`a{${input}}`, `a{${expected}}`));
  }

  for (const [reason, declaration] of [
    ['an unknown component', 'flex-flow:row wrapped'],
    ['a repeated component', 'flex-flow:row row'],
    ['a substitution', 'flex-flow:row var(--a)'],
    ['a CSS-wide keyword beside a component', 'flex-flow:row inherit'],
    ['a comma list', 'column-rule:medium solid,medium dashed'],
    ['a none that no slot is left for', 'list-style:none square'],
    ['an ordinary comment', 'flex-flow:row/**/wrap'],
    ['an important comment', 'flex-flow:row /*! keep */ wrap'],
    ['a hack', '_flex-flow:row wrap'],
  ]) {
    test(`keeps a value with ${reason}`, passthroughCSS(`a{${declaration}}`));
  }

  // postcss-ordered-values orders components; the merge only shortens.
  test(
    'keeps a value whose merged form is no shorter',
    passthroughCSS('a{flex-flow:wrap column}')
  );

  // The initial outline-color differs by engine, so it stays.
  test(
    'keeps an outline color of currentcolor',
    passthroughCSS('a{outline:solid currentcolor}')
  );

  test(
    'shortens a logical border side that stays beside physical borders',
    processCSS(
      'a{border-top:1px solid;border-block-start:medium solid}',
      'a{border-top:1px solid;border-block-start:solid}'
    )
  );
});
