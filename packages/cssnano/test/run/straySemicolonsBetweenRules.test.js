import { suite, test } from 'node:test';
import { processCSSFactory } from '../../../../util/testHelpers.js';
import advancedPreset from '#presets/advanced';
import defaultPreset from '#presets/default';

const { processCSS, passthroughCSS } = processCSSFactory(defaultPreset);
const { passthroughCSS: passthroughAdvanced } =
  processCSSFactory(advancedPreset);

suite('a stray semicolon after the last rule', () => {
  test(
    'does not end up before a rule that a merge puts after it',
    processCSS(
      '.a{color:red;width:1px}.b{height:1px;width:1px};',
      '.a{color:red}.a,.b{width:1px}.b{height:1px}'
    )
  );

  test(
    'does not end up before a rule that a merge puts after it in a media query',
    processCSS(
      '@media print{.a{color:red;width:1px}.b{height:1px;width:1px};}',
      '@media print{.a{color:red}.a,.b{width:1px}.b{height:1px}}'
    )
  );

  test(
    'does not end up before a rule of a later media query that joins the first',
    processCSS(
      '@media print{.a{top:0};}@media print{.b{left:0};}',
      '@media print{.a{top:0}.b{left:0}}'
    )
  );

  test(
    'is removed when only a comment follows it',
    processCSS('.a{top:0};/*! x */', '.a{top:0}/*! x */')
  );

  test(
    'is removed after a trailing declaration in an at-rule so deduplicating that declaration leaves none behind',
    processCSS(
      '@layer a{@media screen{a{top:0}--foo:1;;}}@layer a{@media screen{--foo:1;}}',
      '@layer a{@media screen{a{top:0}}}@layer a{@media screen{--foo:1}}'
    )
  );

  test(
    'moves from a rule to a following declaration so deduplicating that declaration leaves no stray semicolon',
    processCSS(
      '@layer a{@media screen{a{top:0};--foo:1;b{left:0}}}@layer a{@media screen{--foo:1;}}',
      '@layer a{@media screen{a{top:0}b{left:0}}}@layer a{@media screen{--foo:1}}'
    )
  );
});

suite('a stray semicolon between two rules', () => {
  test(
    'keeps the rule after it, which browsers drop, from merging with the rule before it',
    passthroughCSS('.a{top:0};.b{top:0}')
  );

  test(
    'keeps the rule after it, which browsers drop, from merging with the rule after that',
    passthroughCSS('.a{left:0};.b{top:0}.c{top:0}')
  );

  test(
    'keeps the rule after it from merging with a later rule of its selector',
    passthroughCSS('.a{left:0};.b{top:0}.b{right:0}')
  );

  test(
    'stays before the rule after it when the rule before it is removed',
    processCSS('.a{};.b{top:0}', ';.b{top:0}')
  );

  test(
    'goes with the rule after it when that rule is removed',
    processCSS('.a{left:0};.b{}.c{top:0}', '.a{left:0}.c{top:0}')
  );

  test(
    'keeps the raw text of a selector that holds a comment',
    processCSS(
      '.a{left:0};.b/*! x */ .c{top:0}',
      '.a{left:0};.b/*! x */ .c{top:0}'
    )
  );

  test(
    'does not stop merges inside a style rule, where browsers ignore it',
    processCSS('.p{.a{top:0};.b{top:0}}', '.p{.a,.b{top:0}}')
  );
});

suite('a stray semicolon after an at-rule', () => {
  test(
    'keeps the rule after it from merging with a later rule of its selector',
    passthroughCSS('@media print{a{top:0}};a{left:0}a{right:0}')
  );

  test(
    'keeps the rule after it from merging when a comment stands between them',
    processCSS(
      '@media print{a{top:0}};/* x */a{left:0}a{right:0}',
      '@media print{a{top:0}};a{left:0}a{right:0}'
    )
  );

  test(
    'keeps the rule after it from merging when the at-rule is a statement',
    passthroughCSS('@import "x";;a{left:0}a{right:0}')
  );
});

test(
  'a stray semicolon between a rule and an at-rule stays right before the at-rule when the rule is split',
  processCSS(
    '.a{color:red;width:1px}.b{height:1px;width:1px};@media print{a{top:0}}',
    '.a{color:red}.a,.b{width:1px}.b{height:1px};@media print{a{top:0}}'
  )
);

suite('a stray semicolon before an at-rule, which browsers drop', () => {
  test(
    'keeps the at-rule from merging with an equal one before it',
    passthroughCSS('@media print{a{top:0}};@media print{b{top:0}}')
  );

  test(
    'keeps the at-rule from merging with an equal one after it',
    passthroughCSS('.a{top:0};@media print{b{top:0}}@media print{c{left:0}}')
  );

  test(
    'keeps the at-rule from overriding earlier keyframes of its name',
    passthroughCSS(
      '@keyframes a{to{top:0}};@keyframes a{to{top:1px}}.x{animation:a}'
    )
  );

  test(
    'keeps keyframes in the at-rule from overriding those in an equal one',
    passthroughCSS(
      '@media print{@keyframes a{to{top:0}}};@media print{@keyframes a{to{top:1px}}}.x{animation:a}'
    )
  );

  test(
    'keeps its keyframes from standing in for equal ones of another name',
    passthroughAdvanced(
      '@keyframes a{to{top:0}};@keyframes b{to{top:0}}.x{animation:a}.y{animation:b}'
    )
  );

  test(
    'stays when the first rule of the stylesheet is removed before it',
    processCSS('.a{};@media print{b{top:0}}', ';@media print{b{top:0}}')
  );

  test(
    'stays when a charset moves before the at-rule',
    processCSS(
      ';@media print{a{content:"é"}}@charset "utf-8";',
      '@charset "utf-8";;@media print{a{content:"é"}}'
    )
  );

  test(
    'does not pass to the next rule when the at-rule is removed',
    processCSS(';@media print{}.a{top:0}', '.a{top:0}')
  );

  test(
    'does not stop merges inside a style rule, where browsers ignore it',
    processCSS(
      '.p{@media print{.a{top:0}};@media print{.b{top:0}}}',
      '.p{@media print{.a,.b{top:0}}}'
    )
  );
});
