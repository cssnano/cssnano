import { test } from 'node:test';
import {
  processCSSFactory,
  oneStagePlugin,
} from '../../../../util/testHelpers.js';
import convertValues from '../../src/plugins/postcss-convert-values/index.js';

const { processCSS } = processCSSFactory(oneStagePlugin(convertValues));

test(
  'should keep `0` apart from a number it touched, as `0` and `.5px` would join into `0.5px`',
  processCSS('a{margin:0px.5px}', 'a{margin:0 .5px}')
);

test(
  'should keep `0` apart from an ident it touched, as `0top` is not a valid position',
  processCSS('a{background-position:0%top}', 'a{background-position:0 top}')
);

test(
  'should keep `1` apart from a `%` it touched, so the declaration stays invalid',
  processCSS('a{opacity:100%%}', 'a{opacity:1 %}')
);

test(
  'should keep `.5` apart from a `%` it touched, as `.5%` is a valid percentage',
  processCSS('a{opacity:50%%}', 'a{opacity:.5 %}')
);

test(
  'should keep `.5` apart from an exponent ident it touched, as `.5e3` is a valid number',
  processCSS('a{opacity:50%e3}', 'a{opacity:.5 e3}')
);

test(
  'should drop the unit of `0px` before a space',
  processCSS('a{margin:0px .5px}', 'a{margin:0 .5px}')
);

test(
  'should drop the unit of `0px` before a comma',
  processCSS('a{margin:0px,1px}', 'a{margin:0,1px}')
);

test(
  'should keep `1` apart from a `.5` it touched, as they would join into `1.5`',
  processCSS('a{margin:1.0.5}', 'a{margin:1 .5}')
);

test(
  'should keep `0` apart from a url it touched, as `0url(x)` is not a valid value',
  processCSS('a{margin:0%url(x)}', 'a{margin:0 url(x)}')
);

test(
  'should keep `0` apart from a CDC token it touched, as `0-->` would read as a dimension',
  processCSS('a{margin:0%-->}', 'a{margin:0 -->}')
);

test(
  'should keep `0` apart from a bad url it touched, as `0url(x y)` would read as a dimension',
  processCSS('a{margin:0%url(x y)}', 'a{margin:0 url(x y)}')
);

test(
  'should drop the unit of `0%` before a touching lone `.`, as a `.` without a digit cannot continue a number',
  processCSS('a{margin:0%.x}', 'a{margin:0.x}')
);

test(
  'should write a space for a dropped `-`, as `1` and `0` would join into `10`',
  processCSS('a{margin:1-0.0em}', 'a{margin:1 0}')
);

test(
  'should write a space for a dropped `.`, as `left` and `90deg` would join into one ident',
  processCSS('a{transform:left.25turn}', 'a{transform:left 90deg}')
);

test(
  'should keep `-0.0em` after a `+` delimiter as written, as a space could make the `+` an operator',
  processCSS('a{margin:+-0.0em}', 'a{margin:+-0.0em}')
);

test(
  'should keep a shortened value in a custom property apart from the token it touches',
  processCSS('a{--x:left.25turn}', 'a{--x:left 90deg}', {
    transformCustomProperties: true,
  })
);

test(
  'should keep `90deg` apart from a hex escape, which takes in one space of its own',
  processCSS('a{margin:\\9.25turn}', 'a{margin:\\9  90deg}')
);

test(
  'should keep `-+2.0px` as written, as a space before the number would make the `-` an operator',
  processCSS('a{width:calc(10% -+2.0px)}', 'a{width:calc(10% -+2.0px)}')
);

test(
  'should keep `+-0.0px` as written, as a space before the number would make the `+` an operator',
  processCSS('a{width:calc(1px +-0.0px)}', 'a{width:calc(1px +-0.0px)}')
);
