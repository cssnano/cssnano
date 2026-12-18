import assert from 'node:assert/strict';
import { test } from 'node:test';
import asciiLowerCase from '../../src/utils/asciiLowerCase.js';

test('asciiLowerCase folds the ASCII capitals of an ASCII string', () => {
  assert.equal(asciiLowerCase('BLOCK-Name'), 'block-name');
});

test('asciiLowerCase keeps a Kelvin sign while folding ASCII capitals in the same string', () => {
  assert.equal(asciiLowerCase('BLOC\u212A'), 'bloc\u212A');
});
