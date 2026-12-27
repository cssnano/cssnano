import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import postcss from 'postcss';
import { tokenize } from '@csstools/css-tokenizer';
import { hostPlugin } from '../../src/run/host.js';
import { hostPlan } from '../../src/run/hostPlan.js';
import {
  IN_KEYFRAMES,
  IN_PROPERTY,
  hasContextBit,
} from '../../src/run/context.js';

/**
 * A reducer that replaces the value with the names of the context bits it
 * receives, so the output shows the context of each declaration.
 */
const reportContext = (
  /** @type {import('../../src/values/valueBuffer.js').ValueBuffer} */ buffer,
  /** @type {number} */ context
) => {
  const names = [];
  if (hasContextBit(context, IN_KEYFRAMES)) names.push('keyframes');
  if (hasContextBit(context, IN_PROPERTY)) names.push('property');
  const text = names.join(',') || 'none';
  buffer.replace(
    0,
    buffer.tokens().length,
    tokenize({ css: text }).slice(0, -1)
  );
};

/**
 * A stage that reports the context of the declarations of one property.
 * @param {string} property
 * @returns {import('../../src/run/host.js').Stage}
 */
const reportingStage = (property) => ({
  forProperty: (prop) => (prop === property ? reportContext : null),
  customProperties: true,
});

/**
 * @param {string} css
 * @param {string} property
 * @returns {Promise<string>}
 */
async function reportedCss(css, property) {
  const host = hostPlugin(
    hostPlan({
      members: [
        {
          entry: { create: () => reportingStage(property) },
          options: {},
          targets: false,
        },
      ],
    })
  );
  const result = await postcss([host]).process(css, { from: undefined });
  return result.css;
}

describe('the context a value reducer receives', () => {
  test('a declaration outside any at-rule has no context bit', async () => {
    assert.equal(await reportedCss('a{color:red}', 'color'), 'a{color:none}');
  });

  test('a declaration inside @keyframes has the keyframes bit', async () => {
    assert.equal(
      await reportedCss('@keyframes k{from{color:red}}', 'color'),
      '@keyframes k{from{color:keyframes}}'
    );
  });

  test('a declaration inside @-webkit-keyframes has the keyframes bit', async () => {
    assert.equal(
      await reportedCss('@-webkit-keyframes k{from{color:red}}', 'color'),
      '@-webkit-keyframes k{from{color:keyframes}}'
    );
  });

  test('the keyframes bit is read from the at-rule name in any case', async () => {
    assert.equal(
      await reportedCss('@KeyFrames k{from{color:red}}', 'color'),
      '@KeyFrames k{from{color:keyframes}}'
    );
  });

  test('an at-rule whose name only ends in keyframes gives no keyframes bit', async () => {
    assert.equal(
      await reportedCss('@my-keyframes k{from{color:red}}', 'color'),
      '@my-keyframes k{from{color:none}}'
    );
  });

  test('a declaration of a rule nested below @keyframes keeps the keyframes bit', async () => {
    assert.equal(
      await reportedCss('@media print{@keyframes k{to{color:red}}}', 'color'),
      '@media print{@keyframes k{to{color:keyframes}}}'
    );
  });

  test("the same value inside and outside @keyframes in one stylesheet gets each context's result", async () => {
    assert.equal(
      await reportedCss('a{color:red}@keyframes k{from{color:red}}', 'color'),
      'a{color:none}@keyframes k{from{color:keyframes}}'
    );
  });

  test('a direct declaration of @property has the property bit', async () => {
    assert.equal(
      await reportedCss(
        '@property --x{syntax:"*";initial-value:red}',
        'initial-value'
      ),
      '@property --x{syntax:"*";initial-value:property}'
    );
  });

  test('a declaration of a rule nested below @property has no property bit', async () => {
    assert.equal(
      await reportedCss(
        '@property --x{syntax:"*";a{initial-value:red}}',
        'initial-value'
      ),
      '@property --x{syntax:"*";a{initial-value:none}}'
    );
  });

  test('a declaration of @property with a keyframes ancestor has both bits', async () => {
    assert.equal(
      await reportedCss(
        '@keyframes k{@property --x{syntax:"*";initial-value:red}}',
        'initial-value'
      ),
      '@keyframes k{@property --x{syntax:"*";initial-value:keyframes,property}}'
    );
  });
});
