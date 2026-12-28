import { describe, test } from 'node:test';
import {
  oneStagePlugin,
  usePostCSSPlugin,
  processCSSFactory,
  withTargets,
} from '../../../../util/testHelpers.js';
import colormin from '../../src/plugins/postcss-colormin/index.js';

const plugin = oneStagePlugin(colormin);

const { passthroughCSS, processCSS } = processCSSFactory(plugin);

test(
  'should minify lowercase color values',
  processCSS('h1{color:yellow}', 'h1{color:#ff0}')
);

test(
  'should minify uppercase color values',
  processCSS('h1{COLOR:YELLOW}', 'h1{COLOR:#ff0}')
);

test(
  'should minify color values (2)',
  processCSS(
    'h1{box-shadow:0 1px 3px rgba(255, 230, 220, 0.5)}',
    'h1{box-shadow:0 1px 3px rgba(255,230,220,.5)}'
  )
);

test(
  'should minify color values (3)',
  processCSS(
    'h1{background:hsla(134, 50%, 50%, 1)}',
    'h1{background:hsl(134,50%,50%)}'
  )
);

test(
  'should minify color values (4)',
  processCSS(
    'h1{text-shadow:1px 1px 2px #000000}',
    'h1{text-shadow:1px 1px 2px #000}'
  )
);

test(
  'should minify color values (5)',
  processCSS(
    'h1{text-shadow:1px 1px 2px rgb(255, 255, 255)}',
    'h1{text-shadow:1px 1px 2px #fff}'
  )
);

test(
  'should minify color values (6)',
  processCSS(
    'h1{text-shadow:1px 1px 2px hsl(0,0%,100%)}',
    'h1{text-shadow:1px 1px 2px #fff}'
  )
);

test(
  'should minify color values (7)',
  processCSS(
    'h1{background:HSLA(134, 50%, 50%, 1)}',
    'h1{background:hsl(134,50%,50%)}'
  )
);

test(
  'should minify color values (8)',
  processCSS('h1{background:#FFFFFF}', 'h1{background:#fff}')
);

test(
  'should minify color values (9)',
  processCSS('h1{background:#F0FFFF}', 'h1{background:azure}')
);

test(
  'should minify color values (11)',
  processCSS(
    'h1{background:#F0FFFF;background:#F0FFFF}',
    'h1{background:azure;background:azure}'
  )
);

describe('Gradients', () => {
  test(
    'should minify color values in background gradients',
    processCSS(
      'h1{background:linear-gradient( #ff0000,yellow )}',
      'h1{background:linear-gradient( red,#ff0 )}'
    )
  );

  test(
    'should minify color values in background gradients (2)',
    processCSS(
      'h1{background:linear-gradient(yellow, orange), linear-gradient(black, rgba(255, 255, 255, 0))}',
      'h1{background:linear-gradient(#ff0, orange), linear-gradient(#000, hsla(0,0%,100%,0))}'
    )
  );

  test(
    'should minify color values in background gradients (3)',
    processCSS(
      'h1{background:linear-gradient(0deg, yellow, black 40%, red)}',
      'h1{background:linear-gradient(0deg, #ff0, #000 40%, red)}'
    )
  );

  test(
    'should minify color stops',
    processCSS(
      'h1{background-image:-webkit-gradient(linear,50% 0%,50% 100%,color-stop(1px, #fbfbfb),color-stop(1px, #ffffff),color-stop(2px, #ffffff),color-stop(2px, #fbfbfb),color-stop(100%, #ececec))}',
      'h1{background-image:-webkit-gradient(linear,50% 0%,50% 100%,color-stop(1px, #fbfbfb),color-stop(1px, #fff),color-stop(2px, #fff),color-stop(2px, #fbfbfb),color-stop(100%, #ececec))}'
    )
  );

  test(
    'should minify hex colors without keywords',
    processCSS(
      'h1{background:linear-gradient(#ffffff,#999999) no-repeat;}',
      'h1{background:linear-gradient(#fff,#999) no-repeat;}'
    )
  );
});

describe('Font and tap-highlight exceptions', () => {
  test(
    'should not minify in font properties',
    passthroughCSS('h1{font-family:black}')
  );

  test(
    'should skip uppercase excluded properties',
    passthroughCSS(
      'h1{FONT:rgb(255,0,0);SRC:rgb(255,0,0);FILTER:rgb(255,0,0);-WEBKIT-TAP-HIGHLIGHT-COLOR:rgba(0,0,0,0)}'
    )
  );

  test(
    'should make an exception for webkit tap highlight color (issue 1)',
    passthroughCSS('h1{-webkit-tap-highlight-color:rgba(0,0,0,0)}')
  );

  test(
    'should not crash on transparent in webkit tap highlight color',
    passthroughCSS('h1{-webkit-tap-highlight-color:transparent}')
  );

  test(
    'should not crash on inherit in webkit tap highlight color',
    passthroughCSS('h1{-webkit-tap-highlight-color:inherit}')
  );

  test(
    'should not treat a Unicode lookalike as a skipped property',
    processCSS('h1{--compoſes:rgb(255,0,0)}', 'h1{--compoſes:red}', {
      transformCustomProperties: true,
    })
  );
});

describe('Math and functions', () => {
  test(
    'should insert a separator after a replacement next to a URL token',
    processCSS(
      'h1{box-shadow:0 0 5px rgb(255,0,0)url(foo.png)}',
      'h1{box-shadow:0 0 5px red url(foo.png)}'
    )
  );

  test(
    'should insert separators after multiple replacements next to URL tokens',
    processCSS(
      'h1{box-shadow:0 0 5px rgb(255,0,0)url(foo.png),0 0 10px rgb(0,255,0)url(bar.png)}',
      'h1{box-shadow:0 0 5px red url(foo.png),0 0 10px #0f0 url(bar.png)}'
    )
  );

  test(
    'should not recognize the nonexistent hwba() function',
    passthroughCSS('h1{color:hwba(120,0%,0%,.5)}')
  );

  test(
    'should not minify in lowercase calc values',
    passthroughCSS('h1{width:calc(100vw / 2 - 6px + 0)}')
  );

  test(
    'should not minify in uppercase calc values',
    passthroughCSS('h1{width:CALC(100vw / 2 - 6px + 0)}')
  );

  test(
    'should not minify colors nested in math functions',
    passthroughCSS('h1{color:calc(rgb(255, 0, 0))}')
  );

  test(
    'should not mangle percentage based rgba values',
    processCSS(
      'h1{color:rgba(50%, 50%, 50%, 0.5)}',
      'h1{color:hsla(0,0%,50%,.5)}'
    )
  );

  test(
    'should preserve colors in malformed and variable math expressions',
    passthroughCSS('h1{color:calc(rgb(255,0,0) + var(--offset))}')
  );

  test(
    'should minify colors in nested recognized functions',
    processCSS(
      'h1{color:color-mix(in srgb, rgb(255, 0, 0), #ffffff)}',
      'h1{color:color-mix(in srgb, red, #fff)}'
    )
  );

  test(
    'should minify colors inside color-mix() arguments',
    processCSS(
      'h1{color:color-mix(in srgb, white 20%, black)}',
      'h1{color:color-mix(in srgb, #fff 20%, #000)}'
    )
  );

  test(
    'should minify nested color functions inside color-mix() arguments',
    processCSS(
      'h1{color:color-mix(in srgb, rgb(255,0,0) 20%, hsl(0,0%,0%))}',
      'h1{color:color-mix(in srgb, red 20%, #000)}'
    )
  );

  test(
    'should minify colors inside light-dark() arguments',
    processCSS(
      'h1{color:light-dark(white, black)}',
      'h1{color:light-dark(#fff, #000)}'
    )
  );

  test(
    'should minify nested color functions inside light-dark() arguments',
    processCSS(
      'h1{color:light-dark(rgb(255,255,255), hsl(0,0%,0%))}',
      'h1{color:light-dark(#fff, #000)}'
    )
  );

  test(
    'should minify a color in a var() fallback',
    processCSS('h1{color:var(--foo, white)}', 'h1{color:var(--foo, #fff)}')
  );

  test(
    'should preserve relative color syntax',
    passthroughCSS('h1{color:rgb(from green r g b)}')
  );

  test(
    'should skip nested colors in every CSS math function',
    passthroughCSS('h1{color:round(up, rgb(255,0,0), 1px)}')
  );

  test(
    'should not minify color names inside url() on color-accepting properties',
    passthroughCSS(
      'h1{background:url("data:image/svg+xml;utf8,<svg><rect fill="white"/></svg>")}'
    )
  );

  test(
    'should not minify color names inside uppercase URL() on color-accepting properties',
    passthroughCSS(
      'h1{background:URL("data:image/svg+xml;utf8,<svg><rect fill="white"/></svg>")}'
    )
  );

  test(
    'should preserve colors inside url() while minifying colors outside url()',
    processCSS(
      'h1{background:white url("data:image/svg+xml;utf8,<svg><rect fill="white"/></svg>")}',
      'h1{background:#fff url("data:image/svg+xml;utf8,<svg><rect fill="white"/></svg>")}'
    )
  );

  test(
    'should convert percentage based rgba values',
    processCSS('h1{color:rgb(100%,100%,100%)}', 'h1{color:#fff}')
  );

  test(
    'should handle errored cases',
    passthroughCSS('h1{color:rgb(50%, 23, 54)}')
  );

  test(
    'should not treat a Unicode lookalike as an hsl() function',
    processCSS('h1{color:hſl(#ff0000)}', 'h1{color:hſl(red)}')
  );
});

describe('Spacing', () => {
  test(
    'should add extra spaces when converting rgb',
    processCSS(
      'h1{background:linear-gradient(rgb(50, 50, 50)0%,blue 100%)}',
      'h1{background:linear-gradient(#323232 0%,blue 100%)}'
    )
  );

  test(
    'should add extra spaces when converting rgb (2)',
    processCSS(
      'h1{background:linear-gradient(rgba(0,0,0,0)0%, blue 100%)}',
      'h1{background:linear-gradient(transparent 0%, blue 100%)}'
    )
  );

  test(
    'should add extra spaces when converting rgb (3)',
    processCSS(
      'h1{background:rgb(1,2,3)url(bar.png)}',
      'h1{background:#010203 url(bar.png)}'
    )
  );

  test(
    'should save extra spaces when converting hex',
    processCSS(
      'h1{background:#F0FFFF url(bar.png)}',
      'h1{background:azure url(bar.png)}'
    )
  );
});

describe('Passthrough and browser quirks', () => {
  test(
    'should passthrough css variables named as a color',
    passthroughCSS('h1{color:var(--white)}')
  );

  test('should passthrough broken syntax', passthroughCSS('h1{color:}'));

  test(
    'should convert rgba(0,0,0,0) to "transparent" for an IE 11 target',
    processCSS(
      'h1{color:rgba(0,0,0,0)}',
      'h1{color:transparent}',
      withTargets('IE 11')
    )
  );

  test(
    'should keep rgba(0,0,0,0) when the query matches no browser, because the targets are unknown',
    passthroughCSS('h1{color:rgba(0,0,0,0)}', withTargets('ie 6 and not ie 6'))
  );

  test(
    'should not mangle colours in the content property',
    passthroughCSS('h2:before{content:"black"}')
  );
});

test('should use the postcss plugin api', usePostCSSPlugin(plugin()));
