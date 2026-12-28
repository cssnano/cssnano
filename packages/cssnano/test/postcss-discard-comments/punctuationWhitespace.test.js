import { describe, test } from 'node:test';

import {
  processCSSFactory,
  oneStagePlugin,
} from '../../../../util/testHelpers.js';

import discardComments from '../../src/plugins/postcss-discard-comments/index.js';

const plugin = oneStagePlugin(discardComments);

const { processCSS } = processCSSFactory(plugin);

describe('Extraneous whitespace suppression around punctuation with comments', () => {
  test(
    'should keep the source whitespace before the closing parenthesis of url() when a comment is removed',
    processCSS('a{background:url("foo" /*c*/)}', 'a{background:url("foo" )}')
  );

  test(
    'should keep the source whitespace before the closing parenthesis of var() when a comment is removed',
    processCSS('a{width:var(--x /*c*/)}', 'a{width:var(--x )}')
  );

  test(
    'should keep the source whitespace before the closing parenthesis of calc() when a comment is removed',
    processCSS(
      'a{width:calc(10px + 20px /*c*/)}',
      'a{width:calc(10px + 20px )}'
    )
  );

  test(
    'should not add whitespace after the opening parenthesis of calc() when a comment is removed',
    processCSS('a{width:calc(/*c*/10px + 20px)}', 'a{width:calc(10px + 20px)}')
  );

  test(
    'should not add whitespace before a comma when a comment touching it is removed',
    processCSS(
      'a{font-family:Helvetica/*c*/, Arial}',
      'a{font-family:Helvetica, Arial}'
    )
  );

  test(
    'should keep the source whitespace before a comma when a comment preceding it is removed',
    processCSS(
      'a{font-family:Helvetica /*c*/, Arial}',
      'a{font-family:Helvetica , Arial}'
    )
  );
  test(
    'should preserve whitespace when no comments are present',
    processCSS(`a { display: block }`, `a { display: block }`)
  );
});
