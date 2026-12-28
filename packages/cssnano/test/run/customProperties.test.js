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
