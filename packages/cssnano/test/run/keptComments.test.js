import { test } from 'node:test';
import preset from '../../src/presets/default.js';
import { processCSSFactory } from '../../../../util/testHelpers.js';

const { processCSS } = processCSSFactory(preset());

/** Expects the value unchanged; only the declaration's semicolon goes. */
const keepsValue = (declaration, options) =>
  processCSS(`a{${declaration};}`, `a{${declaration}}`, options);

test(
  'font-family keeps its important comment, so its quotes stay',
  keepsValue('font-family:"Foo Bar",serif /*!k*/')
);

test(
  'font keeps its important comment, so its value is left as written',
  keepsValue('font:bold 12px "Foo Bar" /*!k*/')
);

test(
  'a gradient keeps its important comment, so its value is left as written',
  keepsValue('background:linear-gradient(to bottom,red 0%,/*!k*/blue 100%)')
);

test(
  'display keeps its important comment, so its keywords stay',
  keepsValue('display:inline /*!k*/ flow-root')
);

test(
  'background-repeat keeps its important comment, so its keywords stay',
  keepsValue('background-repeat:repeat /*!k*/ no-repeat')
);

test(
  'calc() keeps its important comment, so it is not reduced',
  keepsValue('width:calc(1px /*!k*/ + 2px)')
);

const { processCSS: processWithRemoveQuotes } = processCSSFactory(
  preset({
    options: {
      minifyFontValues: { removeQuotes: () => 'font-family' },
    },
  })
);

test(
  'a custom property keeps its comment when removeQuotes is a function',
  processWithRemoveQuotes(
    'a{--x:"Foo Bar",serif/*c*/}',
    'a{--x:"Foo Bar",serif/*c*/}'
  )
);

const { processCSS: processWithoutComments } = processCSSFactory(
  preset({ options: { discardComments: { removeAll: true } } })
);

test(
  'a value that loses its important comment to removeAll is still minified',
  processWithoutComments(
    'a{font-family:"Foo Bar" /*!k*/;}',
    'a{font-family:Foo Bar}'
  )
);
