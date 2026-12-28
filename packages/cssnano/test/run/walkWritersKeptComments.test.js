import { suite, test } from 'node:test';
import assert from 'node:assert/strict';
import postcss from 'postcss';
import { buildRecords } from '../../src/ir/tree/buildRecords.js';
import { declarationPlansOf } from '../../src/run/declarationWalk.js';
import { createRunContext } from '../../src/run/runContext.js';
import { walkDown } from '../../src/run/walkDown.js';
import { tokensText } from '../../src/values/tokensText.js';

suite('the record walk moves the comments after a kept value into it', () => {
  const context = createRunContext(undefined);
  const { records } = buildRecords(
    postcss.parse('a{width:--f(a) /* c */\n/*d*/}'),
    context
  );
  walkDown(records, context, declarationPlansOf([], false, null));
  const rule = records.links.firstChild(records.root.index);
  const decl = records.links.firstChild(rule);

  test('the value list spells the comments and the whitespace before them', () => {
    const { valueList } =
      /** @type {import('../../src/ir/declarationRecord.js').DeclarationRecord} */ (
        records.entry(decl)
      );
    assert.equal(
      tokensText(context.tokenLists.get(valueList)),
      '--f(a) /* c */\n/*d*/'
    );
  });

  test('the block has no comment child left', () => {
    assert.equal(records.links.nextSibling(decl), -1);
  });
});
