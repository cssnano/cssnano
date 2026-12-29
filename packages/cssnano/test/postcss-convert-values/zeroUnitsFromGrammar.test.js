import { describe, test } from 'node:test';
import {
  processCSSFactory,
  oneStagePlugin,
} from '../../../../util/testHelpers.js';
import convertValues from '../../src/plugins/postcss-convert-values/index.js';

const { passthroughCSS, processCSS } = processCSSFactory(
  oneStagePlugin(convertValues)
);

describe('zeros that are only valid with their unit', () => {
  test(
    'keeps the unit where a number-only property ignores a length',
    passthroughCSS('a{flex-grow:0px}')
  );

  test(
    'keeps the percent sign where a length-only property ignores a percentage',
    passthroughCSS('a{border-top-width:0%}')
  );

  test(
    'keeps the unit of overflow-clip-margin, where Chromium rejects a unitless zero',
    passthroughCSS('a{overflow-clip-margin:0px}')
  );

  for (const property of [
    'border-image',
    'mask-border',
    '-webkit-mask-box-image',
  ]) {
    test(
      `keeps the unit of a zero length in ${property}, whose slice takes no length`,
      passthroughCSS(`a{${property}:0px 0px}`)
    );
  }

  for (const property of ['column-width', 'columns', 'size']) {
    test(
      `keeps the percent sign of ${property}, where Chromium rejects a percentage`,
      passthroughCSS(`a{${property}:0%}`)
    );
  }

  test(
    'keeps the unit inside a number-only function, which ignores a length',
    passthroughCSS('a{filter:brightness(0px)}')
  );

  for (const [property, name] of [
    ['filter', 'brightness'],
    ['filter', 'contrast'],
    ['filter', 'grayscale'],
    ['filter', 'invert'],
    ['filter', 'opacity'],
    ['filter', 'saturate'],
    ['filter', 'sepia'],
    ['transform', 'scale'],
    ['transform', 'scaleX'],
    ['transform', 'scaleY'],
    ['transform', 'scaleZ'],
    ['transform', 'scale3d'],
  ]) {
    test(
      `drops the percent sign in ${name}(), where a percentage computes to a number`,
      processCSS(`a{${property}:${name}(0%)}`, `a{${property}:${name}(0)}`)
    );
  }

  for (const [property, name, value] of [
    ['transform', 'rotate', 'rotate(0px)'],
    ['transform', 'rotateX', 'rotateX(0px)'],
    ['transform', 'rotateY', 'rotateY(0px)'],
    ['transform', 'rotateZ', 'rotateZ(0px)'],
    ['transform', 'rotate3d', 'rotate3d(0px,0%,1,0deg)'],
    ['transform', 'skew', 'skew(0px,0%)'],
    ['transform', 'skewX', 'skewX(0px)'],
    ['transform', 'skewY', 'skewY(0px)'],
    ['transform', 'matrix', 'matrix(0px,0%,0,1,0,0)'],
    ['transform', 'matrix3d', 'matrix3d(0px,0%,0,0,0,1,0,0,0,0,1,0,0,0,0,1)'],
    ['transition-timing-function', 'cubic-bezier', 'cubic-bezier(0px,0%,1,1)'],
    ['transition-timing-function', 'steps', 'steps(0px)'],
    ['filter', 'hue-rotate', 'hue-rotate(0px)'],
  ]) {
    test(
      `keeps the units in ${name}(), which ignores lengths and percentages`,
      passthroughCSS(`a{${property}:${value}}`)
    );
  }

  for (const [property, name, percentage, length] of [
    ['filter', 'blur', 'blur(0%)', 'blur(0px)'],
    [
      'filter',
      'drop-shadow',
      'drop-shadow(0% 0% red)',
      'drop-shadow(0px 0px red)',
    ],
    ['transform', 'perspective', 'perspective(0%)', 'perspective(0px)'],
    ['transform', 'translateZ', 'translateZ(0%)', 'translateZ(0px)'],
  ]) {
    test(
      `keeps the percent sign in ${name}(), which only takes lengths`,
      passthroughCSS(`a{${property}:${percentage}}`)
    );

    test(
      `drops the unit of a zero length in ${name}()`,
      processCSS(
        `a{${property}:${length}}`,
        `a{${property}:${length.replaceAll('0px', '0')}}`
      )
    );
  }

  test(
    'stops keeping the percent sign after a length-only function closes',
    processCSS(
      'a{transform:translateZ(0%) translate(0%)}',
      'a{transform:translateZ(0%) translate(0)}'
    )
  );

  test(
    'keeps the unit of a length after a math function closes in scale()',
    passthroughCSS('a{transform:scale(calc(0% + 1),0px)}')
  );

  test(
    'keeps the percent sign of flex-order, which only takes an integer',
    passthroughCSS('a{-ms-flex-order:0%}')
  );

  test(
    'keeps the unit of -webkit-box-flex, which only takes a number',
    passthroughCSS('a{-webkit-box-flex:0px}')
  );

  test(
    'keeps the percent sign of -webkit-box-flex, which only takes a number',
    passthroughCSS('a{-webkit-box-flex:0%}')
  );

  test(
    'drops the unit of a zero length in translate()',
    processCSS('a{transform:translate(0px)}', 'a{transform:translate(0)}')
  );

  for (const [name, input] of [
    ['transform-origin', 'a{transform-origin:left top 0%}'],
    ['clip', 'a{clip:rect(0%,0%,0%,0%)}'],
    ['the third argument of translate3d()', 'a{transform:translate3d(0,0,0%)}'],
  ]) {
    test(
      `keeps the percent sign in ${name}, which takes only a length there`,
      passthroughCSS(input)
    );
  }

  test(
    'keeps the percent sign in the third value of translate, which takes only a length',
    processCSS('a{translate:0px 0px 0%}', 'a{translate:0 0 0%}')
  );

  for (const value of ['0px', '1.0', '001122']) {
    test(
      `keeps border-color:${value} as written, which quirks mode reads as a color`,
      passthroughCSS(`a{border-color:${value}}`)
    );
  }

  // The properties of the hashless hex color quirk in the Quirks Mode standard.
  for (const property of [
    'background-color',
    'border-top-color',
    'border-right-color',
    'border-bottom-color',
    'border-left-color',
    'color',
  ]) {
    test(
      `keeps the numbers of ${property} as written, which quirks mode reads as a color`,
      passthroughCSS(`a{${property}:1.0;${property}:0px;${property}:0%}`)
    );
  }

  test(
    'shortens a number in border-block-color, which quirks mode does not read',
    processCSS('a{border-block-color:1.0}', 'a{border-block-color:1}')
  );

  test(
    'keeps a number as written in the var() fallback of a color',
    passthroughCSS('a{color:var(--c,1.0)}')
  );

  test(
    'keeps the units in a function webref does not define',
    passthroughCSS('a{width:unknown(0px 0%)}')
  );

  test(
    'keeps the percent sign of a grid track, where 0% can behave as auto',
    passthroughCSS('a{grid-template-columns:repeat(2,minmax(0%,1fr))}')
  );

  test(
    'drops the percent sign in the first two arguments of translate3d()',
    processCSS(
      'a{transform:translate3d(0%,0%,0)}',
      'a{transform:translate3d(0,0,0)}'
    )
  );

  test(
    'drops the unit of both zero lengths in transform-origin',
    processCSS('a{transform-origin:0px 0px}', 'a{transform-origin:0 0}')
  );

  test(
    'drops the units of gradient stops in a property that takes no number',
    processCSS(
      'a{background-image:linear-gradient(red 0px,blue 0%)}',
      'a{background-image:linear-gradient(red 0,blue 0)}'
    )
  );
});

describe('zeros that lose their unit only in some positions', () => {
  for (const [subject, input, output] of [
    [
      'the vertices of polygon()',
      'clip-path:polygon(0% 0%,100% 0%,50% 100%)',
      'clip-path:polygon(0 0,100% 0,50% 100%)',
    ],
    [
      'the vertices of polygon() after a rounding',
      'clip-path:polygon(round 1px,0% 0%,9px 9px)',
      'clip-path:polygon(round 1px,0 0,9px 9px)',
    ],
    [
      'the radius and position of circle()',
      'clip-path:circle(0% at 0% 0%)',
      'clip-path:circle(0 at 0 0)',
    ],
    [
      'the radii and position of ellipse()',
      'clip-path:ellipse(0% 40% at 0% 0%)',
      'clip-path:ellipse(0 40% at 0 0)',
    ],
    [
      'the position and stops of radial-gradient()',
      'background:radial-gradient(circle at 0% 0%,rgb(0 0 0) 0%,red 0%)',
      'background:radial-gradient(circle at 0 0,rgb(0 0 0) 0,red 0)',
    ],
    [
      'the position of repeating-radial-gradient()',
      'background:repeating-radial-gradient(AT 0% 0%,red,blue 9px)',
      'background:repeating-radial-gradient(AT 0 0,red,blue 9px)',
    ],
    [
      'the two values of transform-origin',
      'transform-origin:0% 0% 1px',
      'transform-origin:0 0 1px',
    ],
    [
      'the first two values of translate',
      'translate:0%/**/0% 1px',
      'translate:0/**/0 1px',
    ],
    [
      'the tracks of repeat()',
      'grid-template-columns:repeat(2,0px 1fr)',
      'grid-template-columns:repeat(2,0 1fr)',
    ],
    [
      'every argument of translate3d()',
      'transform:translate3d(0px,0px,0px)',
      'transform:translate3d(0,0,0)',
    ],
    ['the size in font', 'font:bold 0px/1 a', 'font:bold 0/1 a'],
    ['the size in font without a line height', 'font:0px a', 'font:0 a'],
  ]) {
    test(
      `drops the unit in ${subject}`,
      processCSS(`a{${input}}`, `a{${output}}`)
    );
  }

  // Without the unit, each of these ignored declarations would become valid.
  for (const [subject, declaration] of [
    ['the rounding of polygon()', 'clip-path:polygon(round 0%,1px 1px)'],
    [
      'the size of a circle in radial-gradient()',
      'background:radial-gradient(circle 0%,red,blue)',
    ],
    ['the count of repeat()', 'grid-template-columns:repeat(0px,1fr)'],
    ['the third value of translate', 'translate:1px 1px 0%'],
    [
      'transform-origin after a var(), which may hold several values',
      'transform-origin:var(--a) 0%',
    ],
    [
      'translate3d() after a var(), which may hold several arguments',
      'transform:translate3d(var(--a),0%)',
    ],
    [
      'a var() fallback in translate, which may hold several values',
      'translate:var(--a,1px 1px 0%)',
    ],
    ['an angle before the size in font', 'font:oblique 0px 9px a'],
  ]) {
    test(`keeps the unit in ${subject}`, passthroughCSS(`a{${declaration}}`));
  }

  test(
    'keeps the percent sign of the size in font, which animates relative to the parent size',
    passthroughCSS('a{font:0%/1 a}')
  );
});

describe('properties where both kinds of zero mean the same', () => {
  for (const property of [
    'gap',
    'row-gap',
    'column-gap',
    'grid-gap',
    'scale',
    'zoom',
    'text-decoration-thickness',
  ]) {
    test(
      `drops the percent sign in ${property}`,
      processCSS(`a{${property}:0%}`, `a{${property}:0}`)
    );
  }

  for (const property of [
    'stroke-width',
    'stroke-dasharray',
    'stroke-dashoffset',
  ]) {
    test(
      `drops the unit in ${property}, where a number is a length in pixels`,
      processCSS(`a{${property}:0px}`, `a{${property}:0}`)
    );
  }

  for (const property of ['tab-size', 'border-image-outset']) {
    test(
      `keeps the unit in ${property}, where a number does not animate to a length`,
      passthroughCSS(`a{${property}:0px}`)
    );
  }
});
