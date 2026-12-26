import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { computedStyles } from '../../../script/merge/rules/lib/cascadeOracle.js';

// Computed styles read in Firefox 162.

/** @param {string} css @param {string} prop */
const valueOf = (css, prop, print = false) =>
  computedStyles(css, { print }).get('div.a')?.[prop];

describe('the cascade oracle on revert-rule', () => {
  const rolledBackToRed = [
    ['.a{color:red}.a{color:revert-rule}', 'color'],
    ['.a{color:red}.a{color:revert-rule!important}', 'color'],
    ['.a{background-color:red}.a{background:revert-rule}', 'background-color'],
    ['.a{color:red;.b{}color:revert-rule}', 'color'],
    ['.a{color:red;@media print{}color:revert-rule}', 'color'],
    ['@scope (.a){color:red;.b{}color:revert-rule}', 'color'],
  ];
  for (const [css, prop] of rolledBackToRed) {
    test(`rolls back to the earlier rule in ${css}`, () => {
      assert.strictEqual(valueOf(css, prop), 'red');
    });
  }

  test('takes each conditional block in @scope as a rule of its own', () => {
    const css =
      '@scope (.a){@media print{color:red}@media print{color:revert-rule}}';
    assert.strictEqual(valueOf(css, 'color', true), 'red');
  });

  const oneRun = [
    '.a{color:red;color:revert-rule}',
    '.a{color:red;/*c*/color:revert-rule}',
    '@scope (.a){color:red;color:revert-rule}',
  ];
  for (const css of oneRun) {
    test(`rolls back the whole run in ${css}`, () => {
      assert.strictEqual(valueOf(css, 'color'), undefined);
    });
  }

  test('reads the keyword as the fallback of a var()', () => {
    assert.strictEqual(
      valueOf('.a{color:red}.a{color:var(--u,REVERT-RULE)}', 'color'),
      'red'
    );
  });
});
