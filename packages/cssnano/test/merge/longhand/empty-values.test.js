import { describe, test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';

const { passthroughCSS } = processCSSFactory(onlyTransform(['mergeLonghand']));

/* A browser ignores an empty value, so it must not override or join another. */
describe('empty values stay out of the merge', () => {
  for (const [kind, empty] of [
    ['empty', ''],
    ['comment-only', '/**/'],
  ]) {
    for (const [earlier, property] of [
      ['border:1px solid red', 'border'],
      ['border-top-width:2px', 'border-top'],
      ['margin-top:1px', 'margin'],
      ['padding-left:1px', 'padding'],
      ['border-top-left-radius:1px', 'border-radius'],
      ['column-width:2em', 'columns'],
      ['column-rule-color:red', 'column-rule'],
      ['outline-color:red', 'outline'],
      ['list-style-type:square', 'list-style'],
      ['text-decoration-color:red', 'text-decoration'],
      ['row-gap:1px', 'gap'],
      ['align-items:center', 'place-items'],
      ['grid-row-start:2', 'grid-row'],
    ]) {
      test(
        `keeps ${earlier} before an ${kind} ${property}`,
        passthroughCSS(`a{${earlier};${property}:${empty}}`)
      );
    }
  }
});
