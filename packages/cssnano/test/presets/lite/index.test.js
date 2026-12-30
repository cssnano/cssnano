import { test } from 'node:test';
import preset from '../../../src/presets/lite.js';
import { processCSSFactory } from '../../../../../util/testHelpers.js';

const { processCSS } = processCSSFactory(preset());

test('Simple test', processCSS('h1 { } ', ''));

test('Simple test #2', processCSS('h1 { color: red} ', 'h1{color:red}'));

test(
  'Simple test with comment',
  processCSS('h1 { color: /** some comment here */ red} ', 'h1{color:red}')
);

test(
  'Simple test with comment #2',
  processCSS(
    `h1 { color: /**
 some comment
 here
 */ red} `,
    'h1{color:red}'
  )
);

test(
  'Simple test with comment #3',
  processCSS(
    `

@media screen and (min-width: 480px) {
    body {
        background-color: lightgreen;
    }
}

#main {
    border: 1px/**
 * Paste or drop some CSS here and explore
 * the syntax tree created by chosen parser.
 * Enjoy!
 */ solid black;
}

ul li {
	padding: 5px;
}
`,
    '@media screen and (min-width: 480px){body{background-color:lightgreen}}#main{border:1px solid black}ul li{padding:5px}'
  )
);

test(
  'Simple test with empty and comment',
  processCSS(
    `h1 { color: /**
 some comment
 here
 */ } `,
    ''
  )
);

test(
  'should collapse multi-character whitespace after @media to a single space without stripping it',
  processCSS(
    '@media   (min-width: 1px) { h1 { color: red } }',
    '@media (min-width: 1px){h1{color:red}}'
  )
);

test(
  'should retain single space before parenthesis after @media under lite preset',
  processCSS(
    '@media (min-width: 1px) { h1 { color: red } }',
    '@media (min-width: 1px){h1{color:red}}'
  )
);

test(
  'should retain single space before parenthesis after @supports under lite preset',
  processCSS(
    '@supports (display: grid) { h1 { color: red } }',
    '@supports (display: grid){h1{color:red}}'
  )
);

test(
  'should keep an empty @keyframes that overrides an earlier one',
  processCSS(
    '@keyframes a{to{top:0}}@keyframes a{}.b{animation:a 1s}',
    '@keyframes a{to{top:0}}@keyframes a{}.b{animation:a 1s}'
  )
);
