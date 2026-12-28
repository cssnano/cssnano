import { test } from 'node:test';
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

// The whitespace around a comment is part of the text that a style query
// compares, so it stays, and removing the comment adds none.
test(
  'a custom property that loses a comment keeps its other whitespace',
  processCSS('a{--x:a,  b/*c*/,c}', 'a{--x:a,  b,c}')
);

test(
  'a style() query in @container that loses a comment keeps its other whitespace',
  processCSS(
    '@container style(--x:a,  b/*c*/,c){a{top:0}}',
    '@container style(--x:a,  b,c){a{top:0}}'
  )
);

test(
  'a style() query in if() that loses a comment keeps its other whitespace',
  processCSS(
    'a{color:if(style(--x:a,  b/*c*/,c):red;else:blue)}',
    'a{color:if(style(--x:a,  b,c):red;else:blue)}'
  )
);

test(
  'the argument of a custom function that loses a comment keeps its other whitespace',
  processCSS('a{width:--f(a,  b/*c*/,c)}', 'a{width:--f(a,  b,c)}')
);

test(
  'the default of a @function parameter that loses a comment keeps its other whitespace',
  processCSS(
    '@function --f(--x:a,  b/*c*/,c){result:1px}',
    '@function --f(--x:a,  b,c){result:1px}'
  )
);

test(
  'the initial-value of an @property that loses a comment keeps its other whitespace',
  processCSS(
    '@property --x{syntax:"*";inherits:true;initial-value:a,  b/*c*/,c}',
    '@property --x{syntax:"*";inherits:true;initial-value:a,  b,c}'
  )
);

test(
  'the result of a @function that loses a comment keeps its other whitespace',
  processCSS(
    '@function --f(){result:a,  b/*c*/,c}',
    '@function --f(){result:a,  b,c}'
  )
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
  'a comment between two tokens that would join leaves a space',
  processCSS('a{--x:a/*c*/b}', 'a{--x:a b}')
);

test(
  'consecutive comments between two tokens that would join leave one space',
  processCSS('a{--x:a/*c*//*d*/b}', 'a{--x:a b}')
);

test(
  'a comment between an identifier and a parenthesis leaves a space, since they would join into a function',
  processCSS('a{--x:a/*c*/(b)}', 'a{--x:a (b)}')
);

test(
  'a comment between two spaces leaves both, since the text keeps its own whitespace',
  processCSS('a{--x:a /*c*/ b}', 'a{--x:a  b}')
);

test(
  'a comment at the end of a custom property leaves no space',
  processCSS('a{--x:a/*c*/;top:0}', 'a{--x:a;top:0}')
);

test(
  'a comment removed beside an important comment leaves no space',
  processCSS('a{--x:a/*c*//*!k*/b}', 'a{--x:a/*!k*/b}')
);

test(
  'a custom property that holds only a comment keeps a space, since older browsers reject an empty value',
  processCSS('a{--x:/*c*/;top:0}', 'a{--x: ;top:0}')
);
