import assert from 'node:assert/strict';
import { test } from 'node:test';
import postcss from 'postcss';
import {
  oneStagePlugin,
  usePostCSSPlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';
import timing from '../../src/plugins/postcss-normalize-timing-functions/index.js';
import { testPassthrough } from './timingProperties.js';

const plugin = oneStagePlugin(timing);

const { processCSS, passthroughCSS, processor } = processCSSFactory(plugin);

testPassthrough(passthroughCSS, 'var(--anim1)');
testPassthrough(passthroughCSS, 'VAR(--anim1)');

test('should pass through broken syntax', passthroughCSS('h1{animation:}'));

test(
  'should preserve nested blocks in an unrecognized timing function',
  passthroughCSS('h1{animation:fade 3s steps(10, calc(1 + (2)))}')
);

test(
  'should reduce recognized functions without touching unrelated functions',
  processCSS(
    'animation-timing-function:cubic-bezier(0,0,1,1),FOO(steps(1, start))',
    'animation-timing-function:linear,FOO(step-start)'
  )
);

test(
  'should preserve malformed timing-function arguments',
  passthroughCSS('h1{animation:fade 3s cubic-bezier(0,/*x*/0,1)}')
);

test(
  'nested blocks do not hide top-level commas',
  processCSS(
    'animation:fade 3s cubic-bezier(0, 0, 1, 1), FOO([a,b], {c:d})',
    'animation:fade 3s linear, FOO([a,b], {c:d})'
  )
);

test(
  'unknown nested content is preserved',
  passthroughCSS('h1{animation:fade 3s FOO(steps(1, start()), [a,b], {c:d})}')
);

test(
  'should supports multiple timing functions (animation-timing-function)',
  processCSS(
    'h1{animation-timing-function: cubic-bezier(0, 0, 1, 1), cubic-bezier(0, 0, 1, 1), steps(1, start)}',
    'h1{animation-timing-function: linear, linear, step-start}'
  )
);

test(
  'should supports multiple timing functions (transition-timing-function)',
  processCSS(
    'h1{transition-timing-function: cubic-bezier(0, 0, 1, 1), cubic-bezier(0, 0, 1, 1), steps(1, start)}',
    'h1{transition-timing-function: linear, linear, step-start}'
  )
);

test(
  'should normalize mixed-case ASCII timing-function properties',
  processCSS(
    'TrAnSiTiOn-TiMiNg-FuNcTiOn:CuBiC-BeZiEr(0,0,1,1)',
    'TrAnSiTiOn-TiMiNg-FuNcTiOn:linear'
  )
);

test(
  'should not match a Unicode lookalike timing-function property',
  passthroughCSS('tranſition-timing-function:cubic-bezier(0,0,1,1)')
);

test('should use the postcss plugin api', usePostCSSPlugin(plugin()));

test('mismatched and unclosed delimiters fail closed', async () => {
  const root = postcss.root();
  root.append(
    postcss.decl({
      prop: 'animation-timing-function',
      value: 'cubic-bezier(0, 0, 1, 1]',
    })
  );
  const result = await processor(root);
  assert.strictEqual(result.root.nodes[0].value, 'cubic-bezier(0, 0, 1, 1]');
});

test('an unrelated malformed block prevents all value transformations', async () => {
  const root = postcss.root();
  root.append(
    postcss.decl({
      prop: 'animation-timing-function',
      value: 'cubic-bezier(0,0,1,1), foo(',
    })
  );
  const result = await processor(root);
  assert.strictEqual(result.root.nodes[0].value, 'cubic-bezier(0,0,1,1), foo(');
});

test(
  'should keep `steps(1.0,start)`, whose count is not an <integer>, instead of making it valid',
  passthroughCSS('h1{animation-timing-function:steps(1.0,start)}')
);

test(
  'should keep an easing keyword apart from the time after it',
  processCSS(
    'a{transition:color .3s cubic-bezier(.25,.1,.25,1)1s}',
    'a{transition:color .3s ease 1s}'
  )
);

test(
  'should keep a step keyword apart from the keyword after it',
  processCSS(
    'a{animation:x 1s steps(1,start)infinite}',
    'a{animation:x 1s step-start infinite}'
  )
);

test(
  'should add no space after a shortened steps(), whose parenthesis ends it',
  processCSS(
    'a{animation:x 1s steps(2,end)infinite}',
    'a{animation:x 1s steps(2)infinite}'
  )
);
