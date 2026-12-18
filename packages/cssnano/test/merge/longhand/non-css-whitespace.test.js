import { test } from 'node:test';
import {
  processCSSFactory,
  withTargets,
} from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';

// Targets that support every shorthand, so only the values decide.
const { passthroughCSS } = processCSSFactory([
  onlyTransform(['mergeLonghand'])(
    withTargets('chrome 120, firefox 120, safari 17')
  ),
]);

/* U+00A0 NO-BREAK SPACE is not CSS whitespace, so browsers ignore a
 * declaration whose value ends in it. A shorthand would make it apply. */
const nbsp = '\u00A0';

test(
  'keeps overflow longhands when one value ends in a no-break space, because browsers ignore that declaration',
  passthroughCSS(`a{overflow-x:hidden;overflow-y:hidden${nbsp}}`)
);

test(
  'keeps list-style longhands when the position ends in a no-break space, because browsers ignore that declaration',
  passthroughCSS(
    `a{list-style-type:disc;list-style-position:inside${nbsp};list-style-image:none}`
  )
);

test(
  'keeps list-style longhands when the type is a CSS-wide keyword ending in a no-break space, because browsers ignore that declaration',
  passthroughCSS(
    `a{list-style-type:inherit${nbsp};list-style-position:inherit;list-style-image:inherit}`
  )
);

test(
  'keeps alignment longhands when one value ends in a no-break space, because browsers ignore that declaration',
  passthroughCSS(`a{align-items:center;justify-items:center${nbsp}}`)
);

test(
  'keeps an alignment longhand after a shorthand ending in a no-break space, because browsers ignore that shorthand',
  passthroughCSS(`a{place-items:center${nbsp};justify-items:start}`)
);

test(
  'keeps grid lines when one is a CSS-wide keyword ending in a no-break space, because browsers ignore that declaration',
  passthroughCSS(`a{grid-row-start:inherit${nbsp};grid-row-end:inherit}`)
);

test(
  'keeps a border-radius before one that is a CSS-wide keyword ending in a no-break space, because browsers ignore the later declaration',
  passthroughCSS(`a{border-radius:1px;border-radius:inherit${nbsp}}`)
);
