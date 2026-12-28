import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import postcss from 'postcss';
import advancedPreset from '#presets/advanced';
import defaultPreset from '#presets/default';
import litePreset from '#presets/lite';
import { defaultPluginNames } from '../../src/presets/presetEntries.js';
import { testTargets } from '../../../../util/testHelpers.js';

const browserslist = { query: testTargets };

/** @param {string} css @param {import('postcss').AcceptedPlugin[]} [plugins] */
async function minify(css, plugins = defaultPreset({ browserslist })) {
  const result = await postcss(plugins).process(css, { from: undefined });
  return result.css;
}

/** @param {string} css @param {string} expected */
function renames(css, expected) {
  return async () => assert.equal(await minify(css), expected);
}

/** @param {string} css */
function keeps(css) {
  return renames(css, css);
}

describe('normalizeNames', () => {
  test(
    'should lowercase a property name, which compares case-insensitively',
    renames('a{COLOR:red}', 'a{color:red}')
  );

  test(
    'should lowercase a vendor property name',
    renames('a{-WEBKIT-Box-Flex:1}', 'a{-webkit-box-flex:1}')
  );

  test(
    'should lowercase an at-rule block name',
    renames('@MEDIA print{a{color:red}}', '@media print{a{color:red}}')
  );

  test(
    'should lowercase an at-rule statement name',
    renames('@IMPORT "a.css";', '@import "a.css";')
  );

  test(
    'should lowercase an at-rule and its descriptors',
    renames(
      '@FONT-FACE{FONT-FAMILY:a;SRC:url(a.woff)}',
      '@font-face{font-family:a;src:url(a.woff)}'
    )
  );

  test('should lowercase the names when it is the only transform on', async () => {
    const disable = defaultPluginNames.filter(
      (name) => name !== 'normalizeNames'
    );
    assert.equal(
      await minify(
        '@MEDIA print{a{COLOR:red}}',
        defaultPreset({ browserslist, disable })
      ),
      '@media print{a{color:red}}'
    );
  });

  test(
    'should keep a custom property, whose name is case-sensitive',
    keeps('a{--Foo:1}')
  );

  test(
    'should keep @CHARSET, which browsers ignore unless it is lowercase',
    keeps('@CHARSET "utf-8";a{color:red}')
  );

  test('should keep a star hack', keeps('a{*COLOR:red}'));

  test('should keep an underscore hack', keeps('a{_COLOR:red}'));

  test('should keep a preprocessor variable', keeps('a{$Foo:1}'));

  test('should keep a Less variable', keeps('@Foo: 1;'));

  test('should keep an escaped property name', keeps('a{COL\\4F R:red}'));

  test('should keep an escaped at-rule name', keeps('@M\\45 DIA print;'));

  test(
    'should keep the names of font feature values, which are case-sensitive',
    keeps('@font-feature-values a{@styleset{Nice-Style:1}}')
  );

  test('should keep the raw value of a renamed declaration', async () => {
    assert.equal(
      await minify('a{COLOR:red /*! keep */}'),
      'a{color:red /*! keep */}'
    );
  });

  test('should be on in the advanced preset', async () => {
    assert.equal(
      await minify('a{COLOR:red}', advancedPreset({ browserslist })),
      'a{color:red}'
    );
  });

  test('should leave names as written in the lite preset', async () => {
    const css = '@MEDIA print{a{COLOR:red}}';
    assert.equal(await minify(css, litePreset({ browserslist })), css);
  });

  test('should leave names as written when turned off', async () => {
    assert.equal(
      await minify(
        '@MEDIA print{a{COLOR:red}}',
        defaultPreset({ browserslist, disable: ['normalizeNames'] })
      ),
      '@MEDIA print{a{COLOR:red}}'
    );
  });

  test(
    'should lowercase a function name',
    renames('a{width:CALC(1px + 2em)}', 'a{width:calc(1px + 2em)}')
  );

  test(
    'should lowercase a nested function name',
    renames('a{width:calc(1px + VAR(--a))}', 'a{width:calc(1px + var(--a))}')
  );

  test(
    'should lowercase a vendor-prefixed function name',
    renames(
      'a{width:-WEBKIT-CALC(1px + 2em)}',
      'a{width:-webkit-calc(1px + 2em)}'
    )
  );

  test(
    'should lowercase a function name that holds a digit',
    renames(
      'a{transform:TRANSLATE3D(1px,2px,3px)}',
      'a{transform:translate3d(1px,2px,3px)}'
    )
  );

  test(
    'should keep the case of the custom property that var() names',
    renames('a{width:VAR(--Foo)}', 'a{width:var(--Foo)}')
  );

  test(
    'should lowercase a quoted url() but not its address',
    renames('a{background:URL("A.png")}', 'a{background:url(A.png)}')
  );

  test(
    'should lowercase the name of an unquoted URL but not its address',
    renames('a{background:URL(A.png)}', 'a{background:url(A.png)}')
  );

  test(
    'should merge rules that differ only in the case of a function name',
    renames(
      'a{width:CALC(1px + 2em)}b{width:calc(1px + 2em)}',
      'a,b{width:calc(1px + 2em)}'
    )
  );

  test(
    'should lowercase a function name that another transform writes',
    renames(
      'a{transform:translate(0,1px)}b{transform:translateY(1px)}',
      'a,b{transform:translatey(1px)}'
    )
  );

  test(
    'should keep a custom function name, which is case-sensitive',
    keeps('a{width:--Foo()}')
  );

  test(
    'should keep the arguments of a custom function, which its body can compare as text',
    keeps('a{width:--f(translateX(1px))}')
  );

  test(
    'should keep a value with style(), which compares text',
    keeps('a{width:IF(style(--a:CALC(1px)):1px;else:2px)}')
  );

  test(
    'should keep a custom property and the container style() query that compares its text',
    keeps(
      '.p{--x:translateX(1px)}@container style(--x:translateX(1px)){a{color:red}}'
    )
  );

  test(
    'should keep a custom property, whose text can be read',
    keeps('a{--a:CALC(1px)}')
  );

  test(
    'should keep initial-value, whose text can be read',
    keeps('@property --a{initial-value:CALC(1px)}')
  );

  test(
    'should keep result, whose text can be read',
    keeps('@function --a(){result:CALC(1px)}')
  );

  test(
    'should keep an escaped function name',
    keeps('a{width:\\43 ALC(1px + 2em)}')
  );

  test(
    'should keep the legacy IE filter functions after a dot',
    keeps('a{filter:progid:DXImageTransform.Microsoft.Alpha(Opacity=50)}')
  );

  test(
    'should keep a legacy IE expression(), which holds JavaScript',
    keeps('a{width:EXPRESSION(parseInt(x))}')
  );

  test('should keep function names in the lite preset', async () => {
    const css = 'a{width:CALC(1px + 2em)}';
    assert.equal(await minify(css, litePreset({ browserslist })), css);
  });

  test('should keep function names when turned off', async () => {
    assert.equal(
      await minify(
        'a{width:FOO(1px)}',
        defaultPreset({ browserslist, disable: ['normalizeNames'] })
      ),
      'a{width:FOO(1px)}'
    );
  });
});
