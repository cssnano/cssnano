import { test } from 'node:test';
import preset from '../../src/presets/default.js';
import { processCSSFactory } from '../../../../util/testHelpers.js';

const { processCSS, passthroughCSS } = processCSSFactory(preset());

// A style query compares an unregistered custom property token by token, so
// `#000` does not match `style(--theme:black)`.
test(
  'a custom property that a @container style() query tests stays as written',
  passthroughCSS('.a{--theme:black}@container style(--theme:black){.b{top:0}}')
);

test(
  'a queried custom property declared after the query stays as written',
  passthroughCSS('@container style(--theme:black){.b{top:0}}.a{--theme:black}')
);

test(
  'a queried custom property spelled with an escape stays as written',
  passthroughCSS(
    String.raw`.a{--them\65:black}@container style(--theme:black){.b{top:0}}`
  )
);

test(
  'a custom property that a queried one refers to stays as written, since its tokens are substituted',
  passthroughCSS(
    '.a{--base:black;--middle:var(--base);--theme:var(--middle)}@container style(--theme:black){.b{top:0}}'
  )
);

test(
  'every value of a queried custom property is searched for references',
  passthroughCSS(
    '.a{--base:black;--theme:var(--base)}.b{--theme:none}@container style(--theme:black){.b{top:0}}'
  )
);

test(
  'a custom property that the value of a style() query refers to stays as written',
  passthroughCSS(
    '.a{--base:black}@container style(--theme:var(--base)){.b{top:0}}'
  )
);

test(
  'a style() query is read past its nested parentheses',
  passthroughCSS(
    '.a{--base:black}@container style(--theme:calc(1px) var(--base)){.b{top:0}}'
  )
);

test(
  'a custom property that a condition names after a style() query is minified',
  processCSS(
    '.a{--other:black}@container style(--theme) and (width>var(--other)){.b{top:0}}',
    '.a{--other:#000}@container style(--theme) and (width>var(--other)){.b{top:0}}'
  )
);

test(
  'a custom property that a style() query in if() tests stays as written, and so does the query',
  passthroughCSS(
    '.a{--theme:black}.b{color:if(style(--theme:black):red;else:blue)}'
  )
);

test(
  'a string is re-quoted in a style() query and in the custom property it tests, so the two still match',
  processCSS(
    ".a{--theme:'x'}@container style(--theme:'x'){.b{top:0}}",
    '.a{--theme:"x"}@container style(--theme:"x"){.b{top:0}}'
  )
);

test(
  'a string is re-quoted in a style() query in if(), as in the custom property it tests',
  processCSS(
    ".a{--theme:'x'}.b{top:if(style(--theme:'x'):1px;else:0)}",
    '.a{--theme:"x"}.b{top:if(style(--theme:"x"):1px;else:0)}'
  )
);

test(
  'a custom property that no style() query tests is minified',
  processCSS(
    '.a{--other:black;--theme:black}@container style(--theme:black){.b{top:0}}',
    '.a{--other:#000;--theme:black}@container style(--theme:black){.b{top:0}}'
  )
);

test(
  'a custom property that a container query names outside style() is minified',
  processCSS(
    '.a{--theme:black}@container (width>calc(1px*var(--theme))){.b{top:0}}',
    '.a{--theme:#000}@container (width>calc(1px*var(--theme))){.b{top:0}}'
  )
);

test(
  'a style() query in if() is minified when no declaration in the stylesheet sets the property it tests, as a declaration elsewhere is',
  processCSS(
    '.b{color:if(style(--theme:black):red;else:blue)}',
    '.b{color:if(style(--theme:#000):red;else:blue)}'
  )
);

test(
  'an initial-value stays as written next to a style() query that tests the property it registers',
  passthroughCSS(
    '@property --size{syntax:"*";inherits:true;initial-value:0.5}.b{top:if(style(--size:0.5):1px;else:0)}'
  )
);
