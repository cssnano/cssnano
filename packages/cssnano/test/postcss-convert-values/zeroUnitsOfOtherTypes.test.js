import { describe, test } from 'node:test';
import {
  processCSSFactory,
  oneStagePlugin,
} from '../../../../util/testHelpers.js';
import convertValues from '../../src/plugins/postcss-convert-values/index.js';

const { passthroughCSS } = processCSSFactory(oneStagePlugin(convertValues));

describe('zeros whose bare spelling is another type in the grammar', () => {
  for (const [type, properties] of [
    ['an integer', ['z-index', 'order', 'column-count', 'orphans']],
    [
      'a number',
      [
        'flex-shrink',
        'font-weight',
        'font-size-adjust',
        'line-height',
        'tab-size',
        'aspect-ratio',
        'flex',
      ],
    ],
    [
      'a length',
      [
        'border-spacing',
        'column-rule-width',
        'outline-offset',
        'outline-width',
        'scroll-margin-top',
        'box-shadow',
        'text-shadow',
        '-webkit-text-stroke-width',
      ],
    ],
  ]) {
    for (const property of properties) {
      test(
        `keeps the percent sign in ${property}, where a bare zero is ${type}`,
        passthroughCSS(`a{${property}:0%}`)
      );
    }
  }

  for (const property of [
    'z-index',
    'order',
    'column-count',
    'orphans',
    'flex-shrink',
    'font-weight',
    'font-size-adjust',
    'line-height',
    'aspect-ratio',
    'flex',
    'zoom',
    'scale',
  ]) {
    test(
      `keeps the length unit in ${property}, where a bare zero is a number`,
      passthroughCSS(`a{${property}:0px}`)
    );
  }
});
