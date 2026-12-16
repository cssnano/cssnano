import { describe, test } from 'node:test';
import {
  processCSSFactory,
  oneStagePlugin,
} from '../../../../util/testHelpers.js';
import minifyParams from '../../src/plugins/postcss-minify-params/index.js';

const plugin = oneStagePlugin(minifyParams);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

describe('Drop redundant parentheses in @supports', () => {
  test(
    'should drop parentheses around a nested or chain in @supports',
    processCSS(
      '@supports (transform-style: preserve-3d) or ((-moz-transform-style: preserve-3d) or ((-o-transform-style: preserve-3d) or (-webkit-transform-style: preserve-3d))) {}',
      '@supports(transform-style:preserve-3d) or (-moz-transform-style:preserve-3d) or (-o-transform-style:preserve-3d) or (-webkit-transform-style:preserve-3d) {}'
    )
  );

  test(
    'should drop parentheses around a nested and chain in @supports',
    processCSS(
      '@supports (display: grid) and ((color: red) and (background: blue)) {}',
      '@supports(display:grid) and (color:red) and (background:blue) {}'
    )
  );

  test(
    'should drop doubled parentheses around a feature in @supports',
    processCSS('@supports ((display: grid)) {}', '@supports(display:grid) {}')
  );

  test(
    'should drop parentheses around a lone not condition in @supports',
    processCSS(
      '@supports (not (display: grid)) {}',
      '@supports not (display:grid) {}'
    )
  );

  test(
    'should keep parentheses around an or chain after not in @supports, because not binds to one parenthesised condition',
    processCSS(
      '@supports not ((display: grid) or (display: flex)) {}',
      '@supports not ((display:grid) or (display:flex)) {}'
    )
  );

  test(
    'should keep parentheses around an or chain inside an and chain in @supports, because and and or cannot mix at one level',
    processCSS(
      '@supports (display: grid) and ((color: red) or (color: blue)) {}',
      '@supports(display:grid) and ((color:red) or (color:blue)) {}'
    )
  );

  test(
    'should keep parentheses around a not condition inside an or chain in @supports, because or must be followed by a parenthesised condition',
    processCSS(
      '@supports (display: flex) or (not (display: grid)) {}',
      '@supports(display:flex) or (not (display:grid)) {}'
    )
  );

  test(
    'should keep the parentheses of a feature in @supports, because a feature needs them',
    processCSS(
      '@supports (width: calc(1px + 2px)) {}',
      '@supports(width:calc(1px + 2px)) {}'
    )
  );

  test(
    'should keep the inner parentheses of an or chain whose last operator has no operand, because the group is not a condition',
    processCSS(
      '@supports (color: red) or ((color: blue) or) {}',
      '@supports(color:red) or ((color:blue) or) {}'
    )
  );

  test(
    'should keep the parentheses of an or chain inside and and or at one level, because the operators are mixed',
    processCSS(
      '@supports (a: x) or ((b: x) or (c: x)) and (d: x) {}',
      '@supports(a:x) or ((b:x) or (c:x)) and (d:x) {}'
    )
  );

  test(
    'should keep the parentheses of a group that contains a function, because the function is not a feature',
    processCSS(
      '@supports (a: x) or (selector(b) or (c: x)) {}',
      '@supports(a:x) or (selector(b) or (c:x)) {}'
    )
  );

  test(
    'should keep the parentheses of a not condition inside not, because the outer not takes a single group',
    processCSS('@supports not (not (a: x)) {}', '@supports not (not (a:x)) {}')
  );

  test(
    'should drop the inner pair of a nested group under not and keep the or chain, because the content takes the operator around it',
    processCSS(
      '@supports not (((a:x) or (b:x))) {}',
      '@supports not ((a:x) or (b:x)) {}'
    )
  );

  test(
    'should drop the inner pair of an or chain when the operator differs only by case, because keywords are case-insensitive',
    processCSS(
      '@supports (a:x) OR ((b:x) or (c:x)) {}',
      '@supports(a:x) OR (b:x) or (c:x) {}'
    )
  );

  test(
    'should leave minified output unchanged when minified again, because a second pass finds no further pair to drop',
    passthroughCSS('@supports not ((a:x) or (b:x)) {}')
  );
});
