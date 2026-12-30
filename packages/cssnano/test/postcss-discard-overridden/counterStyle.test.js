import { test } from 'node:test';
import {
  discardOverriddenPlugins,
  processCSSFactory,
} from '../../../../util/testHelpers.js';

const { passthroughCSS } = processCSSFactory(discardOverriddenPlugins());

// A later @counter-style without valid symbols defines no style, and browsers
// then use the earlier one.
for (const later of ['{}', '{system:fixed}', '{system:cyclic;symbols:B}']) {
  test(
    `should keep a @counter-style before a later one of the same name: ${later}`,
    passthroughCSS(
      `@counter-style a{system:cyclic;symbols:A}@counter-style a${later}`
    )
  );
}

test(
  'should not override across distinct at-rule namespaces',
  passthroughCSS(
    '@counter-style spin{system:cyclic;symbols:A}@keyframes spin{to{top:0}}'
  )
);
