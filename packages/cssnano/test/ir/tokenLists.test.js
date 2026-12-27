import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TokenLists } from '../../src/ir/tokenLists.js';
import { tokens as tokenize } from '../../src/utils/value.js';
import { tokensText } from '../../src/values/tokensText.js';

// Values with a comment, a string, an escape, a CRLF and a NUL, where the
// token text is the most likely to differ from the value's length.
const texts = ['1px /* c */ 2px', '"a\\"b"', 'a\\31 b', 'x\r\ny', 'a\u0000b'];

test('textLength of a pushed list is the length of the text its tokens spell', () => {
  const lists = new TokenLists();
  for (const text of texts) {
    const id = lists.push(tokenize(text));
    assert.strictEqual(
      lists.textLength(id),
      tokensText(lists.get(id)).length,
      `textLength for ${JSON.stringify(text)}`
    );
  }
});

test('textLength of an earlier list is unchanged by a later push', () => {
  const lists = new TokenLists();
  const first = lists.push(tokenize('10px'));
  lists.push(tokenize('a longer value'));
  assert.strictEqual(lists.textLength(first), '10px'.length);
});

test('holdsQueriedText of a list tells whether it holds a style() query or a custom function', () => {
  const lists = new TokenLists();
  const values = {
    'style(--x: a)': true,
    'not STYLE(--x)': true,
    'if(style(--x: a): red; else: blue)': true,
    'st\\79le(--x)': true,
    '--size(1px)': true,
    'var(--size)': false,
    'if(media(print): red; else: blue)': false,
    style: false,
    '"style(--x)"': false,
  };
  for (const [value, expected] of Object.entries(values)) {
    assert.strictEqual(
      lists.holdsQueriedText(lists.push(tokenize(value))),
      expected,
      `holdsQueriedText for ${value}`
    );
  }
});

test('mayHoldRevertRule of a list tells whether it holds the keyword', () => {
  const lists = new TokenLists();
  const values = {
    'revert-rule': true,
    'Revert-Rule': true,
    'revert\\-rule': true,
    'var(--x, revert-rule)': true,
    'if(media(print): revert-rule; else: red)': true,
    'revert-layer': false,
    'revert-rules': false,
    '--revert-rule': false,
    '"revert-rule"': false,
    'revert-rule()': false,
  };
  for (const [value, expected] of Object.entries(values)) {
    assert.strictEqual(
      lists.mayHoldRevertRule(lists.push(tokenize(value))),
      expected,
      `mayHoldRevertRule for ${value}`
    );
  }
});

test('mayHoldRevertRule of a list tells whether a substitution can give the keyword', () => {
  const lists = new TokenLists();
  const values = {
    '--f()': true,
    '\\2d-f()': true,
    'var(--x,--f())': true,
    'attr(x type(*))': true,
    'ATTR(x TYPE(*))': true,
    // Only a `*` syntax gives the keyword, but telling the syntaxes apart is
    // not worth the code.
    'attr(x type(<color>))': true,
    // The arguments are substituted before the type is parsed.
    'attr(x var(--t))': true,
    'attr(var(--n))': true,
    'attr(x env(t))': true,
    'attr(x inherit(--t))': true,
    'attr(x) attr(y)': false,
    'var(--t) attr(x)': false,
    'attr(x)': false,
    'var(--f)': false,
    'image-set("a" type("image/png"))': false,
  };
  for (const [value, expected] of Object.entries(values)) {
    assert.strictEqual(
      lists.mayHoldRevertRule(lists.push(tokenize(value))),
      expected,
      `mayHoldRevertRule for ${value}`
    );
  }
});

test('anyMayHoldRevertRule turns true once a list holds the keyword', () => {
  const lists = new TokenLists();
  lists.push(tokenize('red'));
  assert.strictEqual(lists.anyMayHoldRevertRule, false);
  lists.push(tokenize('revert-rule'));
  assert.strictEqual(lists.anyMayHoldRevertRule, true);
});
