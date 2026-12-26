import { describe, test } from 'node:test';
import {
  processCSSFactory,
  presetEntryPlugin,
} from '../../../../util/testHelpers.js';

const plugin = presetEntryPlugin('zindex');

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

describe('Optimise', () => {
  test(
    'should optimise large z-index values',
    processCSS('h1{z-index:9999}', 'h1{z-index:1}')
  );

  test(
    'should optimise large z-index values (2)',
    processCSS('h1{Z-INDEX:9999}', 'h1{Z-INDEX:1}')
  );

  test(
    'should optimise multiple ascending z-index values',
    processCSS(
      'h1{z-index:150}h2{z-index:350}h3{z-index:600}',
      'h1{z-index:1}h2{z-index:2}h3{z-index:3}'
    )
  );

  test(
    'should optimise multiple descending z-index values',
    processCSS(
      'h1{z-index:600}h2{z-index:350}h3{z-index:150}',
      'h1{z-index:3}h2{z-index:2}h3{z-index:1}'
    )
  );

  test(
    'should optimise multiple unsorted z-index values',
    processCSS(
      'h1{z-index:5}h2{z-index:500}h3{z-index:40}h4{z-index:2}',
      'h1{z-index:2}h2{z-index:4}h3{z-index:3}h4{z-index:1}'
    )
  );

  test(
    'should optimise !important z-index values',
    processCSS(
      'h1{z-index:1337!important}h2{z-index:9001!important}',
      'h1{z-index:1!important}h2{z-index:2!important}'
    )
  );

  test(
    'should not optimise negative z-index values',
    processCSS('h1{z-index:-1}h2{z-index:-2}', 'h1{z-index:-1}h2{z-index:-2}')
  );
});

test(
  'should not convert 0 values',
  processCSS('h1{z-index:0}h2{z-index:10}', 'h1{z-index:0}h2{z-index:1}')
);

test(
  'should not match a Unicode lookalike z-index property',
  passthroughCSS('h1{z-indeſ:9999}')
);

test(
  'should not match z-index as a property substring',
  passthroughCSS('h1{--custom-z-index:100;my-z-index:200}')
);

describe('Mangle', () => {
  test('should not mangle inherit', passthroughCSS('h1{z-index:inherit}'));

  test(
    'should not mangle auto',
    processCSS(
      'h1{z-index:auto}h2{z-index:2000}',
      'h1{z-index:auto}h2{z-index:1}'
    )
  );
});

test(
  "should pass through when it doesn't find a z-index value",
  passthroughCSS('h1{color:#000;font-weight:bold}')
);

test(
  'should abort early if any negative z-indices were found',
  passthroughCSS(
    '.a{z-index:8}.b{z-index:-2}.c{z-index:10}.d{z-index:8}.e{z-index:6}'
  )
);

test(
  'should accept a starting index',
  processCSS('.a{z-index:20}', '.a{z-index:15}', { startIndex: 15 })
);

test(
  'should assign z-index values up to the largest that browsers keep distinct',
  processCSS(
    'h1{z-index:5}h2{z-index:9}',
    'h1{z-index:2147483646}h2{z-index:2147483647}',
    { startIndex: 2147483646 }
  )
);

test(
  'should not rebase when the layers would pass the largest z-index, since browsers would clamp them together',
  passthroughCSS('h1{z-index:5}h2{z-index:9}', { startIndex: 2147483647 })
);

test(
  'should not rebase a non-integer z-index value',
  processCSS('h1{z-index:5.5}h2{z-index:2000}', 'h1{z-index:5.5}h2{z-index:1}')
);

test(
  'should not rebase a z-index value written in exponent notation',
  processCSS('h1{z-index:1e2}h2{z-index:2000}', 'h1{z-index:1e2}h2{z-index:1}')
);

test(
  'should not rebase a z-index value with a unit',
  processCSS('h1{z-index:5px}h2{z-index:2000}', 'h1{z-index:5px}h2{z-index:1}')
);

test(
  'should optimise a z-index value with a leading plus sign',
  processCSS('h1{z-index:+5}h2{z-index:2000}', 'h1{z-index:1}h2{z-index:2}')
);

test(
  'should keep an integer too large to represent exactly, and rebase the others',
  processCSS(
    'h1{z-index:99999999999999999999}h2{z-index:2000}',
    'h1{z-index:99999999999999999999}h2{z-index:1}'
  )
);

test(
  'should abort early if a negative z-index is too large to represent exactly',
  passthroughCSS('h1{z-index:-99999999999999999999}h2{z-index:2000}')
);

describe('A calc() of one number is an <integer>, rounded with halves toward positive infinity', () => {
  test(
    'should rank a calc() among the integers by its rounded value',
    processCSS(
      'h1{z-index:calc(2.5)}h2{z-index:2000}h3{z-index:3}h4{z-index:2}',
      'h1{z-index:2}h2{z-index:3}h3{z-index:2}h4{z-index:1}'
    )
  );

  test(
    'should not rebase next to a calc() that is negative, since the order could change',
    passthroughCSS('h1{z-index:calc(-2.5)}h2{z-index:2000}')
  );

  test(
    'should keep a calc() of a length, which is invalid',
    passthroughCSS('h1{z-index:calc(5px)}')
  );
});
