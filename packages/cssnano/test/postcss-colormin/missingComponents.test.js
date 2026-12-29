import { suite, test } from 'node:test';
import {
  oneStagePlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';
import colormin from '../../src/plugins/postcss-colormin/index.js';

const { processCSS, passthroughCSS } = processCSSFactory(
  oneStagePlugin(colormin)
);

// `none` takes the value of the other color in a mix, a gradient or a
// transition, so a hex color or a name with 0 in its place is another color.
suite('a color with a none component', () => {
  test(
    'should be kept in color-mix(), where red gives it its red component',
    passthroughCSS('a{color:color-mix(in srgb,rgb(none 0 0),red)}')
  );

  test(
    'should be kept when the alpha is none',
    passthroughCSS('a{color:color-mix(in srgb,rgb(0 0 0 / none),red)}')
  );

  test(
    'should be kept in a gradient',
    passthroughCSS(
      'a{background:linear-gradient(in oklch,hsl(none 0% 50%),blue)}'
    )
  );

  test(
    'should be kept as a whole value, which a transition can mix',
    passthroughCSS('a{color:hsl(NONE 100% 50%)}')
  );

  test(
    'should not stop the other colors of the value from being minified',
    processCSS(
      'a{color:color-mix(in srgb,rgb(none 0 0),rgb(255 0 0))}',
      'a{color:color-mix(in srgb,rgb(none 0 0),red)}'
    )
  );
});

// A gray hsl() or hwb() color keeps its hue in a mix in its own color space.
suite('a hue that a mix in hsl or hwb uses', () => {
  test(
    'should be kept in color-mix() in hsl',
    passthroughCSS('a{color:color-mix(in hsl,hsl(120 0% 50%),blue)}')
  );

  test(
    'should be kept in color-mix() in hwb',
    passthroughCSS('a{color:color-mix(in hwb,hwb(120 50% 50%),blue)}')
  );

  test(
    'should be kept in a gradient whose method follows its angle',
    passthroughCSS(
      'a{background:linear-gradient(90deg in HSL longer hue,hsl(120 0% 50%),blue)}'
    )
  );

  test(
    'should not keep rgb() colors, which have no hue to keep',
    processCSS(
      'a{color:color-mix(in hsl,rgb(255 0 0),blue)}',
      'a{color:color-mix(in hsl,red,blue)}'
    )
  );

  test(
    'should not keep hsl() colors mixed in another color space',
    processCSS(
      'a{color:color-mix(in oklch,hsl(120 0% 100%),blue)}',
      'a{color:color-mix(in oklch,#fff,blue)}'
    )
  );

  // `#fff` would be safe here. Keeping the color avoids tracking where the
  // mix ends, for a value that is rare.
  test(
    'should also be kept in the rest of the value, after the mix',
    passthroughCSS(
      'a{background:linear-gradient(in hsl,hsl(120 0% 50%),blue),hsl(0 0% 100%)}'
    )
  );
});
