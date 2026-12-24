import { describe, test } from 'node:test';
import {
  processCSSFactory,
  withTargets,
} from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeRules']);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

const input =
  'a:focus-visible{color:red} b:focus-visible{color:red} a:any-link{color:blue} b:any-link{color:blue}';
const merged =
  'a:focus-visible,b:focus-visible{color:red} a:any-link,b:any-link{color:blue}';

describe('merge-rules browser targets', () => {
  // A selector list with an unsupported pseudo-class is dropped whole, so the rules stay apart.
  for (const query of ['ie 8', 'ie 11', 'edge 15', 'defaults', 'op_mini all']) {
    test(
      `keeps the rules separate for ${query}, which lacks :focus-visible and :any-link`,
      passthroughCSS(input, withTargets(query))
    );
  }

  for (const query of ['last 1 chrome version', 'safari TP']) {
    test(
      `merges the rules for ${query}`,
      processCSS(input, merged, withTargets(query))
    );
  }

  test(
    'merges the rules when stats select only chrome 150',
    processCSS(
      input,
      merged,
      withTargets('> 1%', { stats: { chrome: { 150: 100 } } })
    )
  );
});

// Chrome 8 and Safari 9 only support the -webkit- prefixed pseudo-class. An
// unprefixed selector makes the browser drop its whole merged list, so these rules stay apart.
test(
  'keeps unprefixed :autofill rules apart for chrome 8, which only supports -webkit-autofill',
  processCSS(
    'a:autofill{color:red} b:autofill{color:red}',
    'a:autofill{color:red} b:autofill{color:red}',
    withTargets('chrome 8')
  )
);

test(
  'keeps unprefixed :any-link rules apart for safari 8, which only supports -webkit-any-link',
  processCSS(
    'a:any-link{color:red} b:any-link{color:red}',
    'a:any-link{color:red} b:any-link{color:red}',
    withTargets('safari 8')
  )
);

test(
  'merges rules whose standard pseudo names are uppercase, because pseudo names are ASCII case-insensitive',
  processCSS(
    'a:HOVER{color:red} b::Before{color:red}',
    'a:HOVER,b::Before{color:red}',
    withTargets('last 1 chrome version')
  )
);

test(
  'keeps an uppercase :FOCUS-VISIBLE apart for ie 11, which lacks it',
  passthroughCSS(
    'a:FOCUS-VISIBLE{color:red} b{color:red}',
    withTargets('ie 11')
  )
);
