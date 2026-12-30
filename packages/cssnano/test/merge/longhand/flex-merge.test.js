import { describe, test } from 'node:test';
import {
  processCSSFactory,
  withTargets,
} from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeLonghand']);

const { passthroughCSS, processCSS } = processCSSFactory([
  plugin(withTargets('chrome 120, firefox 120, safari 17')),
]);

/**
 * @param {string} grow
 * @param {string} shrink
 * @param {string} basis
 */
const longhands = (grow, shrink, basis) =>
  `a{flex-grow:${grow};flex-shrink:${shrink};flex-basis:${basis}}`;

describe('written flex reduction', () => {
  for (const [value, expected] of [
    ['0 0 auto', 'none'],
    ['1 1 auto', 'auto'],
    ['1 1 0%', '0%'],
    ['1 1 0px', '0px'],
    ['1 1 10px', '10px'],
    ['2 1 10px', '2 10px'],
    ['2 1', '2'],
    ['1 1', '1'],
    ['auto 0 1', '0 auto'],
    ['1.0 1 AUTO', 'AUTO'],
  ]) {
    test(
      `writes flex:${value} as ${expected}`,
      processCSS(`a{flex:${value}}`, `a{flex:${expected}}`)
    );
  }

  for (const [reason, value] of [
    ['a unitless zero basis, which IE 11 ignores', '1 1 0'],
    ['a function, since 1 1 calc(2) is invalid', '1 1 calc(2)'],
    ['a math basis', '1 1 calc(2px)'],
    ['a substitution', '1 1 var(--a)'],
    ['a negative factor', '-1 1 auto'],
    ['a negative basis', '1 1 -1px'],
    ['a basis of none, which is invalid', '1 1 none'],
    ['a unitless number as the basis', '1 1 2'],
    ['a basis between the factors', '1 auto 1'],
    ['two bases', '1 auto auto'],
    ['a CSS-wide keyword', 'inherit'],
    ['no shorter form', '1 0 auto'],
    ['a lone basis', 'auto'],
    ['zero factors are none only with an auto basis', '0 0 10px'],
    ['a shrink factor other than 1 must stay', '2 0'],
  ]) {
    test(`keeps flex:${value}: ${reason}`, passthroughCSS(`a{flex:${value}}`));
  }

  // Prefixed names are not shortened.
  test('keeps -ms-flex', passthroughCSS('a{-ms-flex:1 1 auto}'));
});

describe('flex longhand merging', () => {
  for (const [values, expected] of [
    [['0', '0', 'auto'], 'none'],
    [['1', '1', 'auto'], 'auto'],
    [['1', '1', '0%'], '0%'],
    [['1', '1', '0'], '0px'],
    [['2', '1', '10px'], '2 10px'],
    [['2', '0', '0'], '2 0 0px'],
    [['0', '1', 'max-content'], '0 max-content'],
    [['initial', '1', '10px'], '0 10px'],
  ]) {
    test(
      `merges ${values.join(', ')} into flex:${expected}`,
      processCSS(
        longhands(.../** @type {[string, string, string]} */ (values)),
        `a{flex:${expected}}`
      )
    );
  }

  for (const [reason, values] of [
    ['a calc() basis', ['1', '1', 'calc(1px)']],
    ['a negative factor', ['-1', '1', 'auto']],
    ['a basis of none', ['1', '1', 'none']],
    ['a percentage factor', ['1%', '1', 'auto']],
  ]) {
    test(
      `keeps longhands with ${reason}, which the shorthand cannot take`,
      passthroughCSS(
        longhands(.../** @type {[string, string, string]} */ (values))
      )
    );
  }

  // A browser without the keyword would drop the factors with the basis.
  for (const [basis, supported, unsupported] of [
    ['content', 'chrome 94, safari 15.4', 'chrome 93'],
    ['min-content', 'chrome 94, safari 16', 'safari 15.4'],
    ['max-content', 'chrome 94, safari 16', 'safari 15.4'],
    ['fit-content', 'chrome 94, firefox 94', 'firefox 93'],
    ['MAX-CONTENT', 'chrome 94, safari 16', 'safari 15.4'],
  ]) {
    test(
      `merges a basis of ${basis} when every target parses it in flex`,
      processCSSFactory([plugin(withTargets(supported))]).processCSS(
        longhands('2', '1', basis),
        `a{flex:2 ${basis}}`
      )
    );

    test(
      `keeps a basis of ${basis} apart for ${unsupported}, which would drop the whole shorthand`,
      processCSSFactory([plugin(withTargets(unsupported))]).passthroughCSS(
        longhands('2', '1', basis)
      )
    );
  }

  test(
    'merges a basis of auto for targets without the newer keywords',
    processCSSFactory([
      plugin(withTargets('chrome 60, safari 12, ie 11')),
    ]).processCSS(longhands('1', '1', 'auto'), 'a{flex:auto}')
  );

  test(
    'merges equal CSS-wide keywords for targets without the newer keywords',
    processCSSFactory([
      plugin(withTargets('chrome 60, safari 12, ie 11')),
    ]).processCSS(longhands('inherit', 'inherit', 'inherit'), 'a{flex:inherit}')
  );

  test(
    'keeps an escaped basis keyword, whose support is not looked up',
    passthroughCSS(longhands('2', '1', 'c\\6fntent'))
  );

  // IE's names share the cascade with the standard ones.
  test(
    'keeps longhands beside -ms-flex-positive',
    passthroughCSS(
      'a{flex-grow:1;-ms-flex-positive:2;flex-shrink:1;flex-basis:auto}'
    )
  );

  test(
    'keeps longhands beside -ms-flex-preferred-size',
    passthroughCSS(
      'a{flex-grow:1;-ms-flex-preferred-size:2px;flex-shrink:1;flex-basis:auto}'
    )
  );

  test(
    'keeps longhands beside -ms-flex-negative',
    passthroughCSS(
      'a{flex-grow:1;-ms-flex-negative:2;flex-shrink:1;flex-basis:auto}'
    )
  );
});
