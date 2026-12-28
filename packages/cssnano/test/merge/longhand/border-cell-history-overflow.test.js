import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeLonghand']);

const { processCSS } = processCSSFactory(plugin);

const oklab = 'oklab(50% 40 59.5)';
const sixteenBefore = Array.from(
  { length: 16 },
  (_, index) => `border-top-color:#${String(index).padStart(6, '0')}`
);

test(
  'keeps the seventeenth border-top-color, the value a target without oklab() still uses, after its cell outgrows the history',
  // The sixteen earlier colours are overridden by the seventeenth, so they are
  // dropped. The oklab() longhands are not merged for ie 11, so no candidate
  // drops the seventeenth.
  processCSS(
    `a{${[...sixteenBefore, 'border-top-color:#000016'].join(';')};border-top-color:${oklab};border-right-color:${oklab};border-bottom-color:${oklab};border-left-color:${oklab}}`,
    `a{border-top-color:#000016;border-top-color:${oklab};border-right-color:${oklab};border-bottom-color:${oklab};border-left-color:${oklab}}`
  )
);
