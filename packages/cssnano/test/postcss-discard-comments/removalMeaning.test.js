import { describe, test } from 'node:test';
import {
  processCSSFactory,
  oneStagePlugin,
} from '../../../../util/testHelpers.js';
import discardComments from '../../src/plugins/postcss-discard-comments/index.js';
import defaultPreset from '../../src/presets/default.js';
import litePreset from '../../src/presets/lite.js';

const { processCSS, passthroughCSS } = processCSSFactory(
  oneStagePlugin(discardComments)
);

// A comment is not whitespace (CSS Syntax 3, section 4.3.2), so removing one
// must not add any where whitespace changes the meaning.
describe('removing a comment keeps what the CSS means', () => {
  test(
    'a comment in a compound selector of @scope adds no descendant combinator',
    processCSS('@scope (.a/*c*/.b){a{top:0}}', '@scope (.a.b){a{top:0}}')
  );

  test(
    'a comment between type selectors of @scope leaves an empty comment, since the selector stays invalid',
    processCSS('@scope (.a/*c*/b){a{top:0}}', '@scope (.a/**/b){a{top:0}}')
  );

  test(
    'whitespace around a comment in @scope stays a descendant combinator',
    processCSS('@scope (.a /*c*/ .b){a{top:0}}', '@scope (.a .b){a{top:0}}')
  );

  test(
    'a comment in selector() of @supports adds no descendant combinator',
    processCSS(
      '@supports selector(a/*c*/.b){a{top:0}}',
      '@supports selector(a.b){a{top:0}}'
    )
  );

  test(
    'a comment in a @layer name adds no whitespace',
    processCSS('@layer a/*c*/.b{a{top:0}}', '@layer a.b{a{top:0}}')
  );

  test(
    'a comment in the layer() of @import adds no whitespace',
    processCSS(
      '@import "x.css" layer(a/*c*/.b);',
      '@import "x.css" layer(a.b);'
    )
  );

  test(
    'a comment in a @page selector adds no whitespace',
    processCSS('@page a/*c*/:first{margin:0}', '@page a:first{margin:0}')
  );

  test(
    'a comment between the parts of a media range operator adds no whitespace',
    processCSS(
      '@media (width>/*c*/=1px){a{top:0}}',
      '@media (width>=1px){a{top:0}}'
    )
  );

  test(
    'a comment in a media query keeps two words apart with a space',
    processCSS(
      '@media screen/*c*/and (color){a{top:0}}',
      '@media screen and (color){a{top:0}}'
    )
  );

  test(
    'whitespace after an escaped parenthesis stays when a comment goes',
    processCSS('a{font-family:x\\( /*c*/ b}', 'a{font-family:x\\( b}')
  );

  test(
    'a comment before a calc() plus adds no whitespace, since the value stays invalid',
    processCSS('a{width:calc(10px/*c*/+ 20px)}', 'a{width:calc(10px+ 20px)}')
  );

  test(
    'a comment before a calc() minus leaves an empty comment, since a space would make the value valid',
    processCSS(
      'a{width:calc(10px/*c*/- 20px)}',
      'a{width:calc(10px/**/- 20px)}'
    )
  );

  test(
    'a comment between a dimension and a negative one leaves a space',
    processCSS('a{margin:1px/*c*/-2px}', 'a{margin:1px -2px}')
  );

  test(
    'a comment in the supports(selector()) of @import leaves an empty comment, since the selector stays invalid',
    processCSS(
      '@import "x.css" supports(selector(a/*c*/b));',
      '@import "x.css" supports(selector(a/**/b));'
    )
  );

  test(
    'a comment in selector() inside if() leaves an empty comment, since the selector stays invalid',
    processCSS(
      'a{color:if(supports(selector(a/*c*/b)):red;else:tan)}',
      'a{color:if(supports(selector(a/**/b)):red;else:tan)}'
    )
  );

  test(
    'a comment in selector() inside if() adds no descendant combinator',
    processCSS(
      'a{color:if(supports(selector(a/*c*/#b)):red;else:tan)}',
      'a{color:if(supports(selector(a#b)):red;else:tan)}'
    )
  );

  test(
    'a comment between the parts of a range operator inside if() adds no whitespace',
    processCSS(
      'a{color:if(media(width>/*c*/=1px):red;else:tan)}',
      'a{color:if(media(width>=1px):red;else:tan)}'
    )
  );

  test(
    'a comment in the qualified name of attr() adds no whitespace',
    processCSS('a{content:attr(b/*c*/|d)}', 'a{content:attr(b|d)}')
  );

  test(
    'a comment between two components of a value leaves a space, even where they stay apart',
    processCSS('a{margin:10%/*c*/20%}', 'a{margin:10% 20%}')
  );

  // A hex escape takes in one whitespace after it, so a comment that ends the
  // escape leaves the whitespace after it to separate two components.
  test(
    'a comment between a hex escape and whitespace leaves two spaces',
    processCSS('a{flex-flow:ro\\77/**/ wrap}', 'a{flex-flow:ro\\77  wrap}')
  );

  test(
    'a comment alone between a hex escape and a component leaves two spaces',
    processCSS('a{flex-flow:ro\\77/**/wrap}', 'a{flex-flow:ro\\77  wrap}')
  );

  test(
    'a comment after a hex escape keeps the descendant combinator between classes',
    processCSS('.\\66/**/ .b{top:0}', '.\\66  .b{top:0}')
  );

  test(
    'a comment after a hex escape keeps the descendant combinator before a type selector',
    processCSS('.\\66/**/ b{top:0}', '.\\66  b{top:0}')
  );

  test(
    'a comment after a hex escape keeps the whitespace of a @media prelude',
    processCSS(
      '@media \\66/**/ and (width:1px){a{top:0}}',
      '@media \\66  and (width:1px){a{top:0}}'
    )
  );

  test(
    'a comment between a hex escape and a comma leaves no space',
    processCSS('a{font-family:\\66/**/,g}', 'a{font-family:\\66,g}')
  );

  test(
    'a comment after an escaped backslash leaves one space, since no hex escape is open',
    processCSS('a{flex-flow:\\\\66/**/ g}', 'a{flex-flow:\\\\66 g}')
  );

  test(
    'a kept comment after an at-rule name keeps one space on each side',
    passthroughCSS('@media /*!k*/ screen{a{top:0}}')
  );

  test(
    'a gap without a removed comment keeps its whitespace',
    passthroughCSS('a{margin:1px  2px /*!k*/}')
  );
});

for (const [name, preset] of [
  ['default', defaultPreset],
  ['lite', litePreset],
]) {
  const { processCSS: minify } = processCSSFactory(preset());

  describe(`the ${name} preset keeps what removing a comment keeps`, () => {
    test(
      'a compound selector of @scope',
      minify('@scope (.a/*c*/.b){a{top:0}}', '@scope (.a.b){a{top:0}}')
    );

    test(
      'an invalid selector of @scope',
      minify('@scope (.a/*c*/b){a{top:0}}', '@scope (.a/**/b){a{top:0}}')
    );

    test(
      'a @layer name',
      minify('@layer a/*c*/.b{a{top:0}}', '@layer a.b{a{top:0}}')
    );

    test(
      'the layer() of @import',
      minify('@import "x.css" layer(a/*c*/.b);', '@import "x.css" layer(a.b);')
    );

    test(
      'an invalid calc() plus',
      minify('a{width:calc(10px/*c*/+ 20px)}', 'a{width:calc(10px+ 20px)}')
    );
  });
}

// postcss-calc counts a comment as the whitespace an operator needs, so the
// default preset gets this case with its upgrade.
test(
  'the lite preset keeps an invalid calc() minus',
  processCSSFactory(litePreset()).processCSS(
    'a{width:calc(10px/*c*/- 20px)}',
    'a{width:calc(10px/**/- 20px)}'
  )
);

// Later stages replace a component with a keyword and merge longhands, so the
// components on both sides of a comment have to stay apart.
describe('the default preset minifies values whose components only a comment separates', () => {
  const { processCSS: minify } = processCSSFactory(defaultPreset());

  test(
    'a hex color after a keyword',
    minify('a{border:solid/*c*/#f00}', 'a{border:solid red}')
  );

  test(
    'a hex color after a length',
    minify('a{box-shadow:0 0 1px/*c*/#ff0000}', 'a{box-shadow:0 0 1px red}')
  );

  test(
    'a time after cubic-bezier()',
    minify(
      'a{transition:color .3s cubic-bezier(.25,.1,.25,1)/*c*/1s}',
      'a{transition:color .3s 1s}'
    )
  );

  test(
    'a time after steps()',
    minify(
      'a{animation:x 1s steps(1,start)/*c*/2s}',
      'a{animation:x 1s step-start 2s}'
    )
  );

  test('equal percentages', minify('a{margin:50%/*c*/50%}', 'a{margin:50%}'));

  test(
    'a shorthand that a longhand merges into',
    minify('a{margin:10%/*c*/20%;margin-left:0}', 'a{margin:10% 20% 10% 0}')
  );
});
