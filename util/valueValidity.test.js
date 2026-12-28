import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import colormin from '../packages/cssnano/src/plugins/postcss-colormin/index.js';
import {
  changedValues,
  invalidBecameValid,
  validBecameInvalid,
  wptDeclarations,
} from './valueValidity.js';
import { oneStagePlugin } from './testHelpers.js';

describe('changedValues', () => {
  test('lists the property, input and output of a declaration the stage changes', async () => {
    const changes = await changedValues(
      'a{color:#ff0000}',
      oneStagePlugin(colormin)()
    );
    assert.deepStrictEqual(changes, [
      { prop: 'color', before: '#ff0000', after: 'red' },
    ]);
  });

  test('omits a declaration the stage leaves as it was', async () => {
    const changes = await changedValues(
      'a{color:red}',
      oneStagePlugin(colormin)()
    );
    assert.deepStrictEqual(changes, []);
  });

  test('lists declarations nested in at-rules, in document order', async () => {
    const changes = await changedValues(
      '@media print{a{color:#ff0000}}b{color:#0000ff}',
      oneStagePlugin(colormin)()
    );
    assert.deepStrictEqual(
      changes.map((change) => change.before),
      ['#ff0000', '#0000ff']
    );
  });
});

const supports = (/** @type {string} */ _prop, /** @type {string} */ value) =>
  value === 'red';

describe('invalidBecameValid', () => {
  test('reports a change whose input the browser rejects and whose output it accepts', () => {
    const change = { prop: 'color', before: 'rd', after: 'red' };
    assert.deepStrictEqual(invalidBecameValid([change], supports), [change]);
  });

  test('accepts a change whose input was already valid', () => {
    const change = { prop: 'color', before: 'red', after: 'red' };
    assert.deepStrictEqual(invalidBecameValid([change], supports), []);
  });

  test('accepts a change whose output is still invalid, because the declaration stays ignored', () => {
    const change = { prop: 'color', before: 'rd', after: 'rd2' };
    assert.deepStrictEqual(invalidBecameValid([change], supports), []);
  });
});

describe('validBecameInvalid', () => {
  test('reports a change whose input the browser accepts and whose output it rejects', () => {
    const change = { prop: 'color', before: 'red', after: 'rd' };
    assert.deepStrictEqual(validBecameInvalid([change], supports), [change]);
  });

  test('accepts a change whose output is still valid', () => {
    const change = { prop: 'color', before: 'red', after: 'red' };
    assert.deepStrictEqual(validBecameInvalid([change], supports), []);
  });
});

describe('wptDeclarations', () => {
  test('collects valid and invalid values, without the expected serialization', () => {
    const html = `<script>
      test_valid_value("color", "red", "rgb(255, 0, 0)");
      test_invalid_value('width', '-1px');
    </script>`;
    assert.deepStrictEqual(wptDeclarations(html), [
      'a{color:red}',
      'a{width:-1px}',
    ]);
  });

  test('skips a string with an escape', () => {
    const html = String.raw`test_valid_value("content", "\"a\"")`;
    assert.deepStrictEqual(wptDeclarations(html), []);
  });

  test('skips a call whose value is not a literal', () => {
    const html = `test_valid_value("color", value);
      test_valid_value("color", \`\${value}\`)`;
    assert.deepStrictEqual(wptDeclarations(html), []);
  });

  test('skips a value that does not stay a single declaration', () => {
    const html = `test_invalid_value("color", "red; top: 0");
      test_invalid_value("color", "red !important");
      test_invalid_value("color", "url(");`;
    assert.deepStrictEqual(wptDeclarations(html), []);
  });
});
