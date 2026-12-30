import { describe, test } from 'node:test';
import {
  oneStagePlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';
import orderedValues from '../../src/plugins/postcss-ordered-values/index.js';

const plugin = oneStagePlugin(orderedValues);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

test(
  'does not classify animation keyword functions as keywords',
  processCSS(
    'a{animation:reverse() bounce 1s running() infinite() ease()}',
    'a{animation:reverse() bounce running() infinite() ease() 1s}'
  )
);

test(
  'preserves animation with trailing operators outside calc',
  passthroughCSS('a{animation:infinite calc(1s)*2}')
);

test(
  'preserves animation with invalid single-argument dimension round()',
  passthroughCSS('a{animation:round(1s) fade ease 1s}')
);

test(
  'should pass through important comments (animation)',
  passthroughCSS(
    'animation: bounce /*!wow*/ 1s linear 2s 5 normal none running'
  )
);

describe('Order', () => {
  test(
    'should order animation consistently (1)',
    passthroughCSS('animation: bounce 1s linear 2s 3 normal none running')
  );

  test(
    'should order animation consistently (2)',
    processCSS(
      'animation: running none normal 3 1s 2s linear bounce',
      'animation: bounce 1s linear 2s 3 normal none running'
    )
  );

  test(
    'should order animation consistently (2) (uppercase property and value)',
    processCSS(
      'ANIMATION: RUNNING NONE NORMAL 3 1S 2S LINEAR BOUNCE',
      'ANIMATION: BOUNCE 1S LINEAR 2S 3 NORMAL NONE RUNNING'
    )
  );

  test(
    'should order animation consistently (3) (timing function keywords)',
    processCSS(
      'animation: ease-in-out 1s bounce',
      'animation: bounce 1s ease-in-out'
    )
  );

  test(
    'should order animation consistently (3) (steps timing function)',
    processCSS(
      'animation: steps(3, start) 1s bounce',
      'animation: bounce 1s steps(3, start)'
    )
  );

  test(
    'should order animation consistently (3) (cubic-bezier timing function)',
    processCSS(
      'animation: cubic-bezier(0, 0.3, 0.6, 1) 1s bounce',
      'animation: bounce 1s cubic-bezier(0, 0.3, 0.6, 1)'
    )
  );

  test(
    'should order animation consistently (3) (linear timing function)',
    processCSS(
      'animation: linear(0, 1) 1s bounce',
      'animation: bounce 1s linear(0, 1)'
    )
  );

  test(
    'should order animation consistently (3) (frames timing function)',
    processCSS(
      'animation: frames(3) 1s bounce',
      'animation: bounce 1s frames(3)'
    )
  );

  test(
    'should order animation consistently (4) (iteration count as number)',
    processCSS('animation: 3 1s bounce', 'animation: bounce 1s 3')
  );

  test(
    'should order animation consistently (4) (iteration count as infinite)',
    processCSS('animation: infinite 1s bounce', 'animation: bounce 1s infinite')
  );

  test(
    'should pass through a negative animation iteration count',
    passthroughCSS('a{animation:-1 1s bounce;animation:bounce 1s -1}')
  );

  test(
    'should pass through url keyframe names',
    passthroughCSS(
      'a{animation:url(x.png) 1s bounce;animation:url("x.png") 1s bounce}'
    )
  );

  test(
    'should pass through animation math with unhandled tokens',
    passthroughCSS(
      'a{animation:calc(1s + 50%) 1s bounce;animation:calc(1s + #abc) 1s bounce}'
    )
  );

  test(
    'should order animation consistently (5) (do not reorder times)',
    processCSS('animation: 1s 2s bounce', 'animation: bounce 1s 2s')
  );

  test(
    'should order animation consistently (5.1) (do not reorder times)',
    processCSS('animation: 1s bounce 2s', 'animation: bounce 1s 2s')
  );

  test(
    'should order animation consistently (6) (direction "normal")',
    processCSS('animation: normal 1s bounce', 'animation: bounce 1s normal')
  );

  test(
    'should order animation consistently (6) (direction "reverse")',
    processCSS('animation: reverse 1s bounce', 'animation: bounce 1s reverse')
  );

  test(
    'should order animation consistently (6) (direction "alternate")',
    processCSS(
      'animation: alternate 1s bounce',
      'animation: bounce 1s alternate'
    )
  );

  test(
    'should order animation consistently (6) (direction "alternate-reverse")',
    processCSS(
      'animation: alternate-reverse 1s bounce',
      'animation: bounce 1s alternate-reverse'
    )
  );

  test(
    'should order animation consistently (7) (fill mode "none")',
    processCSS('animation: none 1s bounce', 'animation: bounce 1s none')
  );

  test(
    'should order animation consistently (7) (fill mode "forwards")',
    processCSS('animation: forwards 1s bounce', 'animation: bounce 1s forwards')
  );

  test(
    'should order animation consistently (7) (fill mode "backwards")',
    processCSS(
      'animation: backwards 1s bounce',
      'animation: bounce 1s backwards'
    )
  );

  test(
    'should order animation consistently (7) (fill mode "both")',
    processCSS('animation: both 1s bounce', 'animation: bounce 1s both')
  );

  test(
    'should order animation consistently (8) (play state "running")',
    processCSS('animation: running 1s bounce', 'animation: bounce 1s running')
  );

  test(
    'should order animation consistently (8) (play state "paused")',
    processCSS('animation: paused 1s bounce', 'animation: bounce 1s paused')
  );

  test(
    'keeps a keyframes name that matches a keyword once its own slot is taken (fill mode), since reordering would swap name and fill mode',
    passthroughCSS('animation: none 1s linear 2s both')
  );

  test(
    'keeps a keyframes name that matches a keyword once its own slot is taken (timing function), since reordering would swap name and timing function',
    passthroughCSS('animation: ease 1s linear')
  );

  test(
    'should order animation with string keyframe names',
    processCSS(
      'a{animation: 1s "fade", 2s ease "bounce"}',
      'a{animation: "fade" 1s,"bounce" 2s ease}'
    )
  );

  test(
    'should pass through animation declarations with excess time values or multiple names',
    passthroughCSS('a{animation: 1s 2s 3s;animation: 1s foo bar}')
  );

  test(
    'should pass through animation declarations with string keyframe names or invalid terms',
    passthroughCSS(
      'a{animation: 1s "foo" "bar";animation: 1s foo "bar";animation: 1s 2 3;animation: 1s foo 10px}'
    )
  );

  test(
    'should pass through animation declarations with percentage or url keyframe names',
    passthroughCSS(
      'a{animation: 1s 50%;animation: 1s foo 50%;animation: 1s url(fade.svg)}'
    )
  );

  test(
    'should pass through animation declarations with structural tokens',
    passthroughCSS(
      'a{animation: 1s #foo ease;animation: 1s (foo) ease;animation: 1s [foo] ease;animation: 1s @foo ease}'
    )
  );

  test(
    'orders animation with negative math duration per CSS Values 4 range clamping',
    processCSS(
      'a{animation: calc(-1s) fade ease;animation: ease calc(-1s) fade}',
      'a{animation: fade calc(-1s) ease;animation: fade calc(-1s) ease}'
    )
  );

  test(
    'should order animation consistently (10) (handle multiple animation values)',
    processCSS(
      'animation: 1s 2s bounce linear, 8s 1s shake ease',
      'animation: bounce 1s linear 2s,shake 8s ease 1s'
    )
  );

  test(
    'should order animation consistently (10) (process prefixed -webkit-animation)',
    processCSS(
      '-webkit-animation: linear bounce 1s 2s',
      '-webkit-animation: bounce 1s linear 2s'
    )
  );

  test(
    'should order animation consistently (11) (process prefixed -moz-animation)',
    processCSS(
      '-moz-animation: linear bounce 1s 2s',
      '-moz-animation: bounce 1s linear 2s'
    )
  );
});

describe('Pass through', () => {
  test(
    'should abort ordering when a var is detected (animation)',
    passthroughCSS(
      'animation: bounce /*!wow*/ 1s var(--linear) 2s 5 normal none running'
    )
  );

  test(
    'should abort ordering when a var is detected (animation) (uppercase "var")',
    passthroughCSS(
      'animation: bounce /*!wow*/ 1s VAR(--linear) 2s 5 normal none running'
    )
  );
});

describe('Keyframes name that is also a longhand keyword', () => {
  // A keyword is read as its longhand before it can be a <keyframes-name>, so
  // moving the name ahead of the keyword that took the slot swaps their roles.
  test(
    'keeps `ease ease-in 1s`, where moving ease-in first would make it the timing function',
    passthroughCSS('a{animation:ease ease-in 1s}')
  );

  test(
    'keeps `normal alternate 1s`, where moving alternate first would make it the direction',
    passthroughCSS('a{animation:normal alternate 1s}')
  );

  test(
    'keeps `1s paused running`, where moving running first would make it the play state',
    passthroughCSS('a{animation:1s paused running}')
  );

  test(
    'keeps `forwards 1s backwards`, where moving backwards first would make it the fill mode',
    passthroughCSS('a{animation:forwards 1s backwards}')
  );

  test(
    'keeps `3 infinite 1s`, where moving infinite first would make it the iteration count',
    passthroughCSS('a{animation:3 infinite 1s}')
  );

  test(
    'keeps `both none`, where moving none first would make it the fill mode and both the name',
    passthroughCSS('a{animation:both none}')
  );

  test(
    'keeps `1s auto`, where moving auto first would make it the duration and 1s the delay',
    passthroughCSS('a{animation:1s auto}')
  );

  test(
    'orders `linear auto`, where auto is the duration in any position',
    processCSS('a{animation:linear auto}', 'a{animation:auto linear}')
  );

  test(
    'keeps the invalid `linear steps(2)`, where moving steps(2) first would make linear the name',
    passthroughCSS('a{animation:linear steps(2)}')
  );

  test(
    'still orders a second `none`, which equals the fill mode it competes with',
    processCSS('a{animation:none 1s none}', 'a{animation:none 1s none}')
  );
});

describe('`auto` duration', () => {
  test(
    'reads the time after an `auto` duration as the delay',
    processCSS('a{animation:linear auto 1s}', 'a{animation:auto linear 1s}')
  );

  test(
    'does not let `auto` take the place of the keyframes name',
    processCSS('a{animation:auto 1s fade}', 'a{animation:fade auto 1s}')
  );

  test(
    'keeps `auto 1s 2s linear`, where `auto` and two times are one too many',
    passthroughCSS('a{animation:auto 1s 2s linear}')
  );

  test(
    'never reads a string as the duration',
    processCSS('a{animation:1s "auto"}', 'a{animation:"auto" 1s}')
  );
});
