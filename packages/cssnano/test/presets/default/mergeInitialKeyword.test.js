import { describe, test } from 'node:test';
import {
  processCSSFactory,
  withTargets,
} from '../../../../../util/testHelpers.js';
import preset from '../../../src/presets/default.js';

const { processCSS } = processCSSFactory(
  preset(withTargets('chrome 120, firefox 120, safari 17'))
);

// An earlier stage writes `currentcolor` as `initial`, which the merge reads.
describe('merging values the preset wrote as initial', () => {
  test(
    'merges column-rule longhands with a currentcolor color',
    processCSS(
      'a{column-rule-width:1px;column-rule-style:solid;column-rule-color:currentcolor}',
      'a{column-rule:1px solid}'
    )
  );

  test(
    'merges border-top longhands with a currentcolor color',
    processCSS(
      'a{border-top-width:1px;border-top-style:solid;border-top-color:currentcolor}',
      'a{border-top:1px solid}'
    )
  );
});

describe('flex through the preset', () => {
  test(
    'keeps the unit of a zero basis',
    processCSS('a{flex:1 1 0px}', 'a{flex:0px}')
  );

  test(
    'merges a zero flex-basis longhand with a unit',
    processCSS('a{flex-grow:1;flex-shrink:1;flex-basis:0px}', 'a{flex:0px}')
  );
});
