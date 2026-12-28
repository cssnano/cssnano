import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { initialValueErrors, missingLonghands } from './browserData.js';

const result = {
  name: 'float',
  value: 'none',
  supported: true,
  accepted: true,
  computed: [{ longhand: 'float', ofValue: 'none', ofInitial: 'none' }],
};

describe('initialValueErrors', () => {
  test('accepts a value that computes to the same as initial', () => {
    assert.deepStrictEqual(initialValueErrors([result]), []);
  });

  test('reports a value that computes to something else than initial', () => {
    const computed = [
      { longhand: 'float', ofValue: 'left', ofInitial: 'none' },
    ];
    assert.deepStrictEqual(initialValueErrors([{ ...result, computed }]), [
      'float:none computes float to left, initial to none',
    ]);
  });

  test('reports a value that the browser rejects', () => {
    assert.deepStrictEqual(
      initialValueErrors([{ ...result, accepted: false }]),
      ['float:none is not accepted']
    );
  });

  test('skips a property that the browser lacks', () => {
    assert.deepStrictEqual(
      initialValueErrors([{ ...result, supported: false, accepted: false }]),
      []
    );
  });
});

describe('missingLonghands', () => {
  test('accepts a longhand the property data lists for the shorthand', () => {
    const expansions = [{ name: 'border', longhands: ['border-top-width'] }];
    assert.deepStrictEqual(missingLonghands(expansions), []);
  });

  test('accepts a prefixed name that sets the property it prefixes', () => {
    const expansions = [
      { name: '-webkit-user-select', longhands: ['user-select'] },
    ];
    assert.deepStrictEqual(missingLonghands(expansions), []);
  });

  test('reports a longhand the property data does not list', () => {
    const expansions = [{ name: 'color', longhands: ['float'] }];
    assert.deepStrictEqual(missingLonghands(expansions), ['color sets float']);
  });

  test('ignores -webkit- longhands', () => {
    const expansions = [{ name: 'color', longhands: ['-webkit-box-flex'] }];
    assert.deepStrictEqual(missingLonghands(expansions), []);
  });
});
