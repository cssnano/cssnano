import { test, describe } from 'node:test';
import postcss from 'postcss';
import preset from '#presets/default';
import { isColor } from '../../../src/merge/longhand/validateWsc.js';
import cssnanoUtils from '#utils';
import assert from 'node:assert/strict';

const processor = postcss(preset());

/* A browser ignores a declaration whose math function has the wrong type, so
 * the merge must not fold it into a shorthand, where it would drop the valid
 * parts or make an ignored declaration take effect. */
const minify = async (css) =>
  (await processor.process(css, { from: undefined })).css;

const sides = (top) =>
  `a{border-top:${top} solid red;border-right:1px solid red;border-bottom:1px solid red;border-left:1px solid red}`;

describe('border width typed as a math function', () => {
  test('should not merge a border whose width is a percentage calculation', async () => {
    assert.doesNotMatch(await minify(sides('calc(10%)')), /border-width:calc/v);
  });

  test('should not fold an invalid width longhand into its shorthand', async () => {
    assert.doesNotMatch(
      await minify('a{border-top:1px solid red;border-top-width:calc(1deg)}'),
      /border-top:calc/v
    );
  });

  test('should keep the valid fallback width before an invalid math width', async () => {
    assert.match(
      await minify(
        'a{border-top-width:1px;border-top-width:calc(10%);border-top-style:solid;border-top-color:red}'
      ),
      /1px/v
    );
  });

  test('should not treat sign() as a width, as it returns a number', async () => {
    assert.doesNotMatch(
      await minify(
        'a{border-top-width:sign(1px);border-top-style:solid;border-top-color:red}'
      ),
      /border-top:/v
    );
  });

  test('should still merge a length-typed math width', async () => {
    assert.equal(
      await minify(sides('calc(1px + 1px)')),
      'a{border-color:red;border-style:solid;border-width:calc(2px) 1px 1px}'
    );
  });
});

test('should not merge a column-width that is not a length', async () => {
  assert.doesNotMatch(
    await minify('a{column-width:calc(1deg);column-count:2}'),
    /columns:/v
  );
});

test('should not merge a corner radius that is not a length-percentage', async () => {
  assert.doesNotMatch(
    await minify(
      'a{border-top-left-radius:calc(1deg);border-top-right-radius:1px;border-bottom-right-radius:1px;border-bottom-left-radius:1px}'
    ),
    /border-radius:calc/v
  );
});

const check = (text) => {
  const list = cssnanoUtils.tokens(text);
  return isColor(text, list, 0, list.length);
};

describe('isColor', () => {
  test('should accept a leading color function', () => {
    assert.equal(check('rgb(0 0 0)'), true);
  });

  test('should reject a color function nested in an unknown function', () => {
    assert.equal(check('foo(rgb(0 0 0))'), false);
  });

  test('should reject a color function nested in a math function', () => {
    assert.equal(check('calc(rgb(0 0 0))'), false);
  });

  test('should reject a vendor-prefixed color function, which no browser parses', () => {
    assert.equal(check('-webkit-rgb(0 0 0)'), false);
  });

  test('should reject text after a color function', () => {
    assert.equal(check('rgb(1 2 3)foo'), false);
  });

  test('should reject text after a color function that holds a substitution', () => {
    assert.equal(check('rgb(var(--a))foo'), false);
  });

  for (const color of [
    'rgb()',
    'rgb(foo)',
    'rgb(1 2)',
    'rgb(1,2 3)',
    'rgb(1 2,3)',
    'rgb(1,2,3,)',
    'rgb(1 2 3 4)',
    'rgb(1 2 3/)',
    'rgb(1,2,3/.5)',
    'rgb(none,2,3)',
    'rgb(1px 2 3)',
    'rgb(90deg 2 3)',
    'rgb(calc(1px) 2 3)',
    'hwb(1,2%,3%)',
    'lab(foo)',
    'color(foo)',
    'color(1 2 3)',
    'color(foo 1 2 3)',
    'rgb(var(foo))',
    'rgb(var())',
    'color(--foo 1 2 3)',
    'rgb(1,50%,3)',
    'rgb(1,calc(50%),3)',
    'hsl(1,2,3)',
    'hsl(1,2%,3)',
    'hsl(50% 1% 2%)',
    'hsl(50%,1%,2%)',
    'hsl(calc(50%) 1% 2%)',
    'hwb(50% 1% 2%)',
    'oklch(50% .1 50%)',
    'rgb(from red r g b)',
    'color-mix(in srgb,red,blue)',
    'light-dark(red,blue)',
  ]) {
    test(`should reject ${color}, whose syntax it does not recognize`, () => {
      assert.equal(check(color), false);
    });
  }

  /* Valid, but colordx does not read them, so they are left as written. */
  for (const color of [
    'rgb(1%2%3%)',
    'rgb(1/**/2 3)',
    'rgb(calc(1) 2 3)',
    'lab(50% 40 59.5)',
    'lch(50% 40 90)',
    'color(display-p3 1 0 0)',
  ]) {
    test(`should reject ${color}, which it cannot check`, () => {
      assert.equal(check(color), false);
    });
  }

  for (const color of [
    'rgb(1,2,3,.5)',
    'rgb(1 2 3/50%)',
    'rgb(none 2 3)',
    'hsl(90deg 1% 2%)',
    'oklch(50% .1 1turn/none)',
    'rgb(var(--a))',
    'rgb(foo(var(--a)))',
    'color(srgb 1 0 0)',
    'RGB(1 2 3)',
    'hwb(90 1% 2%)',
    'oklab(50% .1 .1)',
    'rgb(1%,2%,3%,.5)',
    'rgb(1,2,3,50%)',
    'rgb(1 50% 3)',
    'hsl(90,1%,2%)',
    'hsla(90deg,1%,2%,.5)',
    'hsl(90 1 2)',
  ]) {
    test(`should accept ${color}`, () => {
      assert.equal(check(color), true);
    });
  }
});
