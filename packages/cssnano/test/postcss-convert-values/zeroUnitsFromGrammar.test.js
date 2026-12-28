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
  ]) {
    test(
      `drops the percent sign of a zero in ${name}(), which also takes a number`,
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
});
