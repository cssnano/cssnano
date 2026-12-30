import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['discardDuplicates']);

const { passthroughCSS, processCSS } = processCSSFactory(plugin);

// These pin how two nodes compare today, so the linear rewrite keeps them.
// Non-conditional at-rules are used throughout: sibling @media blocks share a
// scope, which removes rules before the at-rule comparison runs.

test(
  'should keep a declaration that differs from a later one only by its * hack prefix',
  passthroughCSS('a{zoom:1}a{*zoom:1}')
);

test(
  'should compare at-rule children without the text of their comments',
  processCSS('@foo x{.a{x:1}/*a*/}@foo x{.a{x:1}/*b*/}', '@foo x{.a{x:1}/*b*/}')
);

test(
  'should keep at-rules whose children differ only by the text of an important comment',
  passthroughCSS('@foo x{.a{x:1}/*!a*/}@foo x{.a{x:1}/*!b*/}')
);

test(
  'should compare comment-only at-rules without the text of their comments',
  processCSS('@foo x{/*a*/}@foo x{/*b*/}', '@foo x{/*b*/}')
);

test(
  'should keep two blocks that differ only by the text of an important comment',
  passthroughCSS('@media print{/*! a */}@media print{/*! b */}')
);

test(
  'should compare nested rules by selector and declarations, not by the whitespace before them',
  processCSS('@foo x{ a{x:1}}@foo x{a{x:1}}', '@foo x{a{x:1}}')
);

// At-rule names are ASCII case-insensitive, so the two at-rules are one.
test(
  'should remove an at-rule whose name differs from a later one only by ASCII case',
  processCSS('@Foo x{.a{x:1}}@foo x{.a{x:1}}', '@foo x{.a{x:1}}')
);

test(
  'should keep nested declarations that differ only by !important',
  passthroughCSS('@foo x{.a{x:1}}@foo x{.a{x:1!important}}')
);

// Property names are ASCII case-insensitive, so `COLOR` and `color` are one
// property; custom properties are case-sensitive, so `--Foo` and `--foo` are not.
test(
  'should remove a declaration whose property name differs from a later one only by ASCII case',
  processCSS('a{color:red;COLOR:red}', 'a{COLOR:red}')
);

test(
  'should keep custom properties whose names differ only by case',
  passthroughCSS('a{--Foo:1;--foo:1}')
);

test(
  'should keep property names that differ by a non-ASCII letter, since only ASCII letters fold',
  passthroughCSS('a{coloſ:red;color:red}')
);

test(
  'should remove a declaration whose property name is an escaped spelling of a later one',
  processCSS('a{\\63olor:red;color:red}', 'a{color:red}')
);

test(
  'should remove a custom property whose name is an escaped spelling of a later one',
  processCSS('a{--\\61:1;--a:1}', 'a{--a:1}')
);

test(
  'should remove a declaration that repeats a later one after a stray semicolon, since the semicolon is no hack',
  processCSS('a{zoom:1;;zoom:1}', 'a{;zoom:1}')
);

test(
  'should keep a declaration that differs from a later one only by a * hack after a stray semicolon',
  passthroughCSS('a{;*zoom:1;zoom:1}')
);

test(
  'should keep the equal @else blocks of two chains, each of which belongs to its own @when',
  passthroughCSS(
    '@when media(print){a{top:0}}@else{a{color:red}}@when media(screen){a{top:0}}@else{a{color:red}}'
  )
);

test(
  'should keep the equal @media blocks that each start a chain',
  passthroughCSS(
    '@media print{a{top:0}}@else{a{color:red}}@media print{a{top:0}}@else{a{color:blue}}'
  )
);
