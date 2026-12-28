import { describe, test } from 'node:test';
import {
  processCSSFactory,
  oneStagePlugin,
} from '../../../../util/testHelpers.js';
import convertValues from '../../src/plugins/postcss-convert-values/index.js';

const { passthroughCSS, processCSS } = processCSSFactory(
  oneStagePlugin(convertValues)
);
const convertCustom = { transformCustomProperties: true };

describe('Lowercase units', () => {
  test(
    'should lowercase a unit, since units compare ASCII-case-insensitively',
    processCSS('a{width:10PX}', 'a{width:10px}')
  );

  test(
    'should lowercase the unit of a shortened number',
    processCSS('a{width:0.01PX}', 'a{width:.01px}')
  );

  test(
    'should lowercase a flex unit, which is never converted',
    processCSS('a{grid-template-columns:1FR}', 'a{grid-template-columns:1fr}')
  );

  test(
    'should lowercase resolution units, which are never converted',
    processCSS(
      'a{a:96DPI;b:1DPCM;c:2Dppx;d:2X}',
      'a{a:96dpi;b:1dpcm;c:2dppx;d:2x}'
    )
  );

  test(
    'should lowercase Hz, matching the kHz the converter writes',
    processCSS('a{a:10Hz}', 'a{a:10hz}')
  );

  test(
    'should keep a custom property, which scripts and style queries can read as text',
    passthroughCSS('a{--x:10PX}')
  );

  test(
    'should keep the unit case of a custom property it may convert, since its text can be read',
    passthroughCSS('a{--x:10PX}', convertCustom)
  );

  test(
    'should keep the unit case of an @property initial value it may convert, since its text can be read',
    passthroughCSS(
      '@property --x{syntax:"*";inherits:false;initial-value:10PX}',
      convertCustom
    )
  );

  test(
    'should keep the unit case of an @function result it may convert, since its text can be read',
    passthroughCSS('@function --f(){result:10PX}', convertCustom)
  );

  test(
    'should lowercase the exponent with the unit',
    processCSS('a{width:1E3VW}', 'a{width:1e3vw}')
  );

  test(
    'should lowercase an exponent whose unit is lowercase already',
    processCSS('a{width:1E3vw}', 'a{width:1e3vw}')
  );

  test(
    'should keep the exponent of an unknown unit, whose meaning is not known',
    passthroughCSS('a{width:1E3Rpx}')
  );

  test(
    'should keep an unknown unit, whose meaning is not known',
    passthroughCSS('a{width:10Rpx}')
  );

  test(
    'should keep an escaped unit, which is not respelled',
    passthroughCSS('a{width:10\\50 X}')
  );

  test(
    'should keep a dimension in an alpha value, which is invalid',
    passthroughCSS('a{opacity:10PX}')
  );
});
