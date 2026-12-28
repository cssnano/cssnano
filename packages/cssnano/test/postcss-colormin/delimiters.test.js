import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import postcss from 'postcss';
import {
  oneStagePlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';
import colormin from '../../src/plugins/postcss-colormin/index.js';

const plugin = oneStagePlugin(colormin);

const { passthroughCSS, processCSS } = processCSSFactory(plugin);

describe('Delimiter tracking and math boundaries', () => {
  test(
    'should preserve nested parentheses in math expressions',
    passthroughCSS('h1{color:calc((100vw - 20px) / 2)}')
  );

  test('should fail closed on unbalanced delimiters in math functions', async () => {
    const root = postcss.root();
    const rule = postcss.rule({ selector: 'h1' });
    const decl = postcss.decl({ prop: 'color', value: 'calc(100vw - 20px' });
    rule.append(decl);
    root.append(rule);

    await postcss([plugin()]).process(root, { from: undefined });
    assert.strictEqual(decl.value, 'calc(100vw - 20px');
  });

  test('should fail closed on unbalanced delimiters in color functions', async () => {
    const root = postcss.root();
    const rule = postcss.rule({ selector: 'h1' });
    const decl = postcss.decl({ prop: 'color', value: 'rgb(255, 0, 0' });
    rule.append(decl);
    root.append(rule);

    await postcss([plugin()]).process(root, { from: undefined });
    assert.strictEqual(decl.value, 'rgb(255, 0, 0');
  });
});

describe('Colors that touch the token before them', () => {
  test(
    'should keep a color name apart from the keyword before it',
    processCSS('a{border:solid#f00}', 'a{border:solid red}')
  );

  test(
    'should keep a color name apart from the dimension before it',
    processCSS('a{box-shadow:0 0 1px#f00}', 'a{box-shadow:0 0 1px red}')
  );

  test(
    'should keep a color name apart from the color before it',
    processCSS('a{border-color:#ff0000#c0c0c0}', 'a{border-color:red silver}')
  );

  test(
    'should keep a color name apart from the color function before it',
    processCSS(
      'a{border-color:rgb(255,0,0)#c0c0c0}',
      'a{border-color:red silver}'
    )
  );

  test(
    'should add no space before a color that stays a hash',
    processCSS('a{border:solid#aabbcc}', 'a{border:solid#abc}')
  );

  test(
    'should add no space between a percentage and a color name, which cannot join',
    processCSS('a{background:50%#f00}', 'a{background:50%red}')
  );
});

test(
  'should keep a space before a name that replaces a hash after a `-`, as `-red` is one ident',
  processCSS('a{color:-#f00}', 'a{color:- red}')
);
