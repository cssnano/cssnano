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
});
