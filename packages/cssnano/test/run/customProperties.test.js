import assert from 'node:assert/strict';
import { test } from 'node:test';
import postcss from 'postcss';
import preset from '../../src/presets/default.js';
import { processCSSFactory } from '../../../../util/testHelpers.js';

const { processCSS, passthroughCSS } = processCSSFactory(preset());

// A style query compares a custom property as text. The property and the query
// may be in different files, so neither side can be rewritten.
test(
  'a custom property keeps its quotes, since a style() query compares them',
  passthroughCSS("a{--theme:'x'}")
);

test(
  'a custom property whose dashes are escaped keeps its quotes, since it is the same property',
  passthroughCSS(String.raw`a{\--theme:'x'}`)
);

test(
  'the initial-value of an @property keeps its quotes, since a style() query compares them',
  passthroughCSS(
    `@property --theme{syntax:"*";inherits:true;initial-value:'x'}`
  )
);

test(
  'the initial-value of an @property keeps its number, since a style() query compares it',
  passthroughCSS(
    '@property --ratio{syntax:"*";inherits:true;initial-value:0.50}'
  )
);

test(
  'a style() query in @container keeps its quotes, since the custom property it tests does',
  passthroughCSS("@container style(--theme:'x'){a{top:0}}")
);

test(
  'a style() query in if() keeps its color, since the custom property it tests does',
  passthroughCSS('a{color:if(style(--theme:black):red;else:blue)}')
);

test(
  'the argument of a custom function keeps its quotes, since a style() query can test the parameter',
  passthroughCSS("a{width:--size('x')}")
);

test(
  'the default of a custom function parameter keeps its quotes, since a style() query can test it',
  passthroughCSS("@function --size(--name:'x'){result:1px}")
);

test(
  'the result of a custom function keeps its quotes, since it can become a custom property',
  passthroughCSS("@function --name(){result:'x'}")
);

test(
  'an if() without a style() query is minified',
  processCSS(
    'a{color:if(media(print):black;else:blue)}',
    'a{color:if(media(print):#000;else:blue)}'
  )
);

test(
  'a container query beside a style() query is left as written, since the prelude is kept whole',
  passthroughCSS("@container name (width>1px) and style(--x:'a'){a{top:0}}")
);

test(
  'a custom function in @supports keeps its quotes, since a style() query can test the parameter',
  processCSS(
    "@supports (width:--f( 'a' )){a{top:0}}",
    "@supports(width:--f( 'a' )){a{top:0}}"
  )
);

test(
  'a selector with a `--` functional name is still minified, since a style query does not compare it',
  processCSS("a:--foo('x') > b{top:0}", 'a:--foo("x")>b{top:0}')
);

test(
  'a media prelude with a custom function is kept whole, since a style() query can test the parameter',
  processCSS(
    "@media (min-width:--f('a')) and (min-width: 100.0px){a{top:0}}",
    "@media(min-width:--f('a')) and (min-width: 100.0px){a{top:0}}"
  )
);

// A style query compares comments too, so the text that is kept keeps them.
test(
  'a custom property keeps its comment and whitespace, since a style() query compares them',
  passthroughCSS('a{--x:a,  b/*c*/,c}')
);

test(
  'a style() query in @container keeps its comment, since the custom property it tests does',
  passthroughCSS('@container style(--x:a,  b/*c*/,c){a{top:0}}')
);

test(
  'a style() query in if() keeps its comment, since the custom property it tests does',
  passthroughCSS('a{color:if(style(--x:a,  b/*c*/,c):red;else:blue)}')
);

test(
  'the argument of a custom function keeps its comment, since a style() query can test the parameter',
  passthroughCSS('a{width:--f(a,  b/*c*/,c)}')
);

test(
  'the default of a @function parameter keeps its comment, since a style() query can test it',
  passthroughCSS('@function --f(--x:a,  b/*c*/,c){result:1px}')
);

test(
  'the initial-value of an @property keeps its comment, since a style() query compares it',
  passthroughCSS(
    '@property --x{syntax:"*";inherits:true;initial-value:a,  b/*c*/,c}'
  )
);

test(
  'the result of a @function keeps its comment, since it can become a custom property',
  passthroughCSS('@function --f(){result:a,  b/*c*/,c}')
);

test(
  'an initial-value without a semicolon keeps the comments at its end, since a style() query compares them',
  passthroughCSS(
    '@property --x{syntax:"*";inherits:true;initial-value:a /*c*/ /*d*/}'
  )
);

test(
  'a result without a semicolon keeps the comment at its end, since it can become a custom property',
  passthroughCSS('@function --f(){result:a/*c*/}')
);

test(
  'a value that calls a custom function keeps the comment at its end without a semicolon, as it does with one',
  passthroughCSS('a{width:--f(a)/*c*/}')
);

test(
  'a comment after the semicolon of a result is removed, since it is not part of the value',
  processCSS('@function --f(){result:a;/*c*/}', '@function --f(){result:a}')
);

test(
  'a comment between a result and a nested at-rule is removed, since a semicolon ended the value',
  processCSS(
    '@function --f(){result:a;/*c*/@media print{result:b}}',
    '@function --f(){result:a;@media print{result:b}}'
  )
);

test(
  'a comment at the end of an ordinary value without a semicolon is removed',
  processCSS('a{color:red/*c*/}', 'a{color:red}')
);

test(
  'an uppercase @CONTAINER style() query keeps its quotes, since at-rule names ignore case',
  passthroughCSS("@CONTAINER style(--x:'a'){a{top:0}}")
);

test(
  'an uppercase @FUNCTION parameter default keeps its quotes, since at-rule names ignore case',
  passthroughCSS("@FUNCTION --f(--x:'a'){result:1px}")
);

test(
  'an ordinary value that loses a comment still has its whitespace cleaned up',
  processCSS('a{margin:1px  2px/*c*/}', 'a{margin:1px 2px}')
);

test(
  'a comment before the value of a custom property goes, since browsers trim it',
  processCSS('a{--x:/*c*/a}', 'a{--x:a}')
);

test(
  'a custom property that holds only a comment keeps it, since it is the value',
  passthroughCSS('a{--x:/*c*/;top:0}')
);

// Rules whose kept text differs only by a comment must not merge.
test(
  'custom properties that differ by a comment between spaces do not merge',
  passthroughCSS('a{--x:a /*c*/ b}b{--x:a  b}')
);

test(
  'custom properties with different comments do not merge',
  passthroughCSS('a{--x:a /*c*/ b}b{--x:a /*d*/ b}')
);

test(
  'custom properties that differ by a comment after the value do not merge',
  passthroughCSS('a{--x:a/*c*/}b{--x:a}')
);

test(
  'style() queries that differ by a comment do not merge',
  passthroughCSS(
    '@container style(--x:a /*c*/ b){a{top:0}}@container style(--x:a  b){b{top:0}}'
  )
);

test(
  'equal custom properties with equal comments still merge',
  processCSS('a{--x:a /*c*/ b}b{--x:a /*c*/ b}', 'a,b{--x:a /*c*/ b}')
);

test('custom properties that differ by a comment do not merge when discardComments is disabled', async () => {
  const css = 'a{--x:a /*c*/ b}b{--x:a  b}';
  const result = await postcss(
    preset({ disable: ['discardComments'] })
  ).process(css, { from: undefined });
  assert.equal(result.css, css);
});
