import assert from 'node:assert/strict';
import { test } from 'node:test';
import postcss from 'postcss';
import { oneStagePlugin } from '../../../../util/testHelpers.js';
import orderedValues from '../../src/plugins/postcss-ordered-values/index.js';

// Reads `animation` from the grammar in CSS Animations 2, on purpose without
// the plugin's own rule: a mistake shared by both would go unseen.

const easing =
  /^(?:linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end|(?:cubic-bezier|steps|linear)\(.*\))$/v;
const time = /^(?:-?[\d.]+m?s|calc\(.*s\))$/v;

/** The longhands other than the name, in the order they claim a component. */
const longhands = [
  [
    'duration',
    (word) => word === 'auto' || (time.test(word) && !word.startsWith('-')),
  ],
  ['easing', (word) => easing.test(word)],
  ['delay', (word) => time.test(word)],
  ['iterationCount', (word) => /^(?:infinite|[\d.]+)$/v.test(word)],
  [
    'direction',
    (word) => /^(?:normal|reverse|alternate|alternate-reverse)$/v.test(word),
  ],
  ['fillMode', (word) => /^(?:none|forwards|backwards|both)$/v.test(word)],
  ['playState', (word) => /^(?:running|paused)$/v.test(word)],
];

/** `none`, a string, or an identifier that is not reserved. */
const isName = (word) =>
  /^(?:"[^"]*"|[a-z][a-z\-]*)$/v.test(word) &&
  !/^(?:inherit|initial|unset|revert|revert-layer|default)$/v.test(word);

/**
 * The longhands that a single animation sets, or null if it is invalid. The
 * first time is always the duration, and a keyword is a name only when no
 * other longhand can take it.
 *
 * @param {string[]} words
 * @return {Record<string, string> | null}
 */
function parseAnimation(words) {
  const firstTime = words.find((word) => time.test(word));
  if (firstTime?.startsWith('-') && !words.includes('auto')) return null;

  const result = {};
  for (const word of words) {
    const match = longhands.find(
      ([longhand, accepts]) => !(longhand in result) && accepts(word)
    );
    if (match) {
      result[match[0]] = word;
    } else if (!('name' in result) && isName(word)) {
      result.name = word;
    } else {
      return null;
    }
  }
  return result;
}

const allWords = [
  'fade "fade" "auto" "none" none auto',
  '0s 1s 200ms -1s calc(1s)',
  'linear ease ease-in ease-out ease-in-out step-start step-end',
  'steps(2) linear(0,1) cubic-bezier(0,0,1,1)',
  '0 3 .5 -1 infinite',
  'normal reverse alternate alternate-reverse',
  'forwards backwards both',
  'running paused',
  'inherit default 1px 50%',
].flatMap((words) => words.split(' '));

/** One word per component, and the two that several components accept. */
const fewWords = 'fade 1s linear 2s 3 reverse both paused auto none'.split(' ');

const inputs = [
  ...allWords.map((word) => [word]),
  ...allWords.flatMap((a) => allWords.map((b) => [a, b])),
  ...fewWords.flatMap((a) =>
    fewWords.flatMap((b) => fewWords.map((c) => [a, b, c]))
  ),
];

/** Orders every input in one stylesheet, which is far faster than one each. */
function orderAll() {
  const css = inputs.map((words) => `a{animation:${words.join(' ')}}`).join('');
  const { root } = postcss([oneStagePlugin(orderedValues)()]).process(css, {
    from: undefined,
  });
  return root.nodes.map((rule) => rule.first.value);
}

const samples = orderAll().map((output, index) => ({
  input: inputs[index].join(' '),
  output,
  before: parseAnimation(inputs[index]),
  after: parseAnimation(output.split(' ')),
}));

test('ordering a valid animation keeps the value of every longhand', () => {
  const valid = samples.filter(({ before }) => before !== null);
  assert.deepEqual(
    valid.map(({ input, after }) => ({ input, longhands: after })),
    valid.map(({ input, before }) => ({ input, longhands: before }))
  );
});

test('an invalid animation stays as written, so it cannot become valid', () => {
  const invalid = samples.filter(({ before }) => before === null);
  assert.deepEqual(
    invalid.map(({ output }) => output),
    invalid.map(({ input }) => input)
  );
});
