import { describe, test } from 'node:test';
import {
  processCSSFactory,
  withTargets,
} from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeLonghand']);

const modern = processCSSFactory([
  plugin(withTargets('chrome 120, firefox 120, safari 17')),
]);
const { passthroughCSS, processCSS } = modern;

// IE 11 does not support the `initial` keyword.
const legacy = processCSSFactory([plugin(withTargets('ie 11'))]);

describe('merging longhands set to initial', () => {
  test(
    'reads initial as the initial value of a pair longhand',
    processCSS(
      'a{column-rule-width:1px;column-rule-style:solid;column-rule-color:initial}',
      'a{column-rule:1px solid}'
    )
  );

  test(
    'reads INITIAL in any letter case',
    processCSS('a{flex-direction:INITIAL;flex-wrap:wrap}', 'a{flex-flow:wrap}')
  );

  test(
    'keeps the longhands when a target does not support initial',
    legacy.passthroughCSS(
      'a{column-rule-width:1px;column-rule-style:solid;column-rule-color:initial}'
    )
  );

  // The initial outline-color differs by engine.
  test(
    'keeps outline-color:initial unmerged',
    passthroughCSS(
      'a{outline-width:1px;outline-style:solid;outline-color:initial}'
    )
  );

  // Only `initial` has one value per longhand.
  test(
    'keeps longhands that mix inherit with other values',
    passthroughCSS(
      'a{column-rule-width:1px;column-rule-style:solid;column-rule-color:inherit}'
    )
  );

  test(
    'keeps one shared initial for longhands that are all initial',
    processCSS(
      'a{flex-direction:initial;flex-wrap:initial}',
      'a{flex-flow:initial}'
    )
  );

  test(
    'reads initial as the initial value of a physical border side',
    processCSS(
      'a{border-top-width:1px;border-top-style:solid;border-top-color:initial}',
      'a{border-top:1px solid}'
    )
  );

  test(
    'keeps border longhands when a target does not support initial',
    legacy.passthroughCSS(
      'a{border-top-width:1px;border-top-style:solid;border-top-color:initial}'
    )
  );

  // Merged, the side would apply where the browser drops each longhand.
  test(
    'keeps a side of initial longhands when a target does not support initial',
    legacy.passthroughCSS(
      'a{border-top-width:initial;border-top-style:initial;border-top-color:initial;border-left-width:1px}'
    )
  );

  // A keyword that all border longhands share is left as written.
  test(
    'keeps border longhands that are all initial',
    passthroughCSS(
      'a{border-top-width:initial;border-top-style:initial;border-top-color:initial}'
    )
  );

  test(
    'reads initial as the initial values of a border side shorthand',
    processCSS(
      'a{border:1px solid red;border-top:initial}',
      'a{border:1px solid red;border-top:none}'
    )
  );

  // IE 11 does not support the `initial` keyword.
  test(
    'keeps an initial border side shorthand when a target does not support it',
    legacy.passthroughCSS('a{border:1px solid red;border-top:initial}')
  );

  // `inherit` stands for no one value, so it stops the merge.
  test(
    'keeps side widths beside an inherited color',
    passthroughCSS(
      'a{border-color:inherit;border-top-width:1px;border-right-width:1px;border-bottom-width:1px;border-left-width:1px}'
    )
  );

  // Only `initial` has one value per longhand.
  test(
    'keeps border longhands that mix inherit with other values',
    passthroughCSS(
      'a{border-top-width:1px;border-top-style:solid;border-top-color:inherit}'
    )
  );
});
