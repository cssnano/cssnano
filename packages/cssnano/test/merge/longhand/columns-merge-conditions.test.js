import assert from 'node:assert/strict';
import { test, describe } from 'node:test';
import postcss from 'postcss';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
const plugin = onlyTransform(['mergeLonghand']);
import { reduceColumnsRuns } from './helpers/reduceRuns.js';
import { onlyTransform } from '../onlyTransform.js';

const { passthroughCSS, processCSS } = processCSSFactory(plugin);

describe('support-dependent (env()) merge blocking', () => {
  test(
    'should save fallbacks for column-width that use env()',
    passthroughCSS(
      'h1{column-width:1px;column-width:env(safe-area-inset-bottom);column-count:2}'
    )
  );

  test(
    'should merge column values that only repeat a plain value',
    processCSS(
      'h1{column-width:2px;column-width:3px;column-count:2}',
      'h1{columns:3px 2}'
    )
  );
});

describe('column-height shorthand syntax', () => {
  test(
    'should pass through a shorthand that sets a column height',
    passthroughCSS('h1{columns:30em / 10em}')
  );

  test(
    'should pass through a shorthand that sets a column height without spaces',
    passthroughCSS('h1{columns:30em/10em}')
  );

  test(
    'should pass through a three component shorthand',
    passthroughCSS('h1{columns:30em 2 / 10em}')
  );

  test(
    'should not treat a slash inside calc as column-height syntax',
    passthroughCSS('h1{columns:calc(30em/2)}')
  );

  test(
    'should distinguish a top-level slash after a nested function',
    passthroughCSS('h1{columns:calc(30em/2) / 10em}')
  );

  test(
    'should preserve comments around a top-level slash',
    passthroughCSS('h1{columns:30em/**//10em}')
  );
});

describe('column-height merge blocking', () => {
  test(
    'should not merge longhands past a column height in the same rule',
    passthroughCSS('h1{column-height:5em;column-width:20em;column-count:2}')
  );

  test(
    'should not merge longhands when another rule sets a column height',
    passthroughCSS('h1{column-height:5em}h2{column-width:20em;column-count:2}')
  );

  test(
    'should not explode a shorthand when another rule sets a column height',
    passthroughCSS('h1{column-height:5em}h2{columns:2}')
  );
});

describe('column-wrap merge blocking', () => {
  test(
    'should not merge longhands past a column wrap, which columns resets',
    passthroughCSS('h1{column-wrap:wrap;column-width:20em;column-count:2}')
  );

  test(
    'should not merge longhands when another rule sets a column wrap',
    passthroughCSS('h1{column-wrap:wrap}h2{column-width:20em;column-count:2}')
  );
});

describe('column-height merge blocking', () => {
  test(
    'should not merge longhands when another rule sets a column height with a slash',
    passthroughCSS('h1{columns:30em/10em}h2{column-width:20em;column-count:2}')
  );

  test(
    'should merge longhands when another rule contains a numerical division',
    processCSS(
      'h1{columns:calc(100px/3)}h2{column-width:20em;column-count:2}',
      'h1{columns:calc(100px/3)}h2{columns:20em 2}'
    )
  );

  test(
    'should merge longhands beside a shorthand containing a numerical division sign',
    processCSS(
      'h1{columns:calc(100px/3);column-width:20em;column-count:2}',
      'h1{columns:20em 2}'
    )
  );

  test(
    'should ignore slashes in nested square and curly blocks',
    processCSS(
      'h1{columns:calc(100px/3);column-width:20em;column-count:2}',
      'h1{columns:20em 2}'
    )
  );

  test(
    'should detect a top-level slash without whitespace',
    passthroughCSS('h1{columns:30em/**//10em}')
  );
});

describe('direct columns reducer contract', () => {
  test('merges longhands into shorthand when called directly on a rule', () => {
    const root = postcss.parse('h1{column-width:12em;column-count:3}');
    const rule = /** @type {import('postcss').Rule} */ (root.first);
    reduceColumnsRuns(rule);
    assert.strictEqual(rule.toString(), 'h1{columns:12em 3}');
  });

  test('preserves fallbacks when called directly on a rule', () => {
    const root = postcss.parse(
      'h1{column-width:12em;column-width:var(--w);column-count:3}'
    );
    const rule = /** @type {import('postcss').Rule} */ (root.first);
    reduceColumnsRuns(rule);
    assert.strictEqual(
      rule.toString(),
      'h1{column-width:12em;column-width:var(--w);column-count:3}'
    );
  });

  test('normalizes a singleton columns shorthand directly on a rule', () => {
    const root = postcss.parse('h1{columns:3 auto}');
    const rule = /** @type {import('postcss').Rule} */ (root.first);
    reduceColumnsRuns(rule);
    assert.strictEqual(rule.toString(), 'h1{columns:3}');
  });
});

describe('unrelated border rollback interaction', () => {
  test(
    'reduces column pair when an unrelated border rewrite reverts on the same rule',
    processCSS(
      'h1{border:1px solid red;border-top:2px dashed blue;border-left-width:3px;column-width:12em;column-count:3}',
      'h1{border:1px solid red;border-top:2px dashed blue;border-left-width:3px;columns:12em 3}'
    )
  );
});

describe('ordered shorthand/longhand interleavings', () => {
  test(
    'supersedes earlier longhands when followed by a shorthand',
    processCSS(
      'h1{column-width:10em;column-count:2;columns:20em 3}',
      'h1{columns:20em 3}'
    )
  );

  test(
    'overrides one component of an earlier shorthand with a later longhand',
    processCSS('h1{columns:10em 2;column-width:20em}', 'h1{columns:20em 2}')
  );

  test(
    'overrides count of an earlier shorthand with a later longhand',
    processCSS('h1{columns:10em 2;column-count:4}', 'h1{columns:10em 4}')
  );

  test(
    'handles interleaved longhand, shorthand, and overriding longhand',
    processCSS(
      'h1{column-count:3;columns:10em 2;column-width:15em}',
      'h1{columns:15em 2}'
    )
  );

  test(
    'overrides both components of an earlier shorthand with subsequent longhands',
    processCSS(
      'h1{columns:10em 2;column-width:20em;column-count:4}',
      'h1{columns:20em 4}'
    )
  );
});

describe('important and non-important lanes', () => {
  test(
    'merges normal and important lanes independently in the same rule',
    processCSS(
      'h1{column-width:10em;column-count:2;column-width:20em !important;column-count:4 !important}',
      'h1{columns:10em 2;columns:20em 4 !important}'
    )
  );

  test(
    'leaves incomplete normal lane unmerged while merging complete important lane',
    processCSS(
      'h1{column-width:10em;column-width:20em !important;column-count:4 !important}',
      'h1{column-width:10em;columns:20em 4 !important}'
    )
  );

  test(
    'leaves incomplete important lane unmerged while merging complete normal lane',
    processCSS(
      'h1{column-width:10em;column-count:2;column-count:4 !important}',
      'h1{columns:10em 2;column-count:4 !important}'
    )
  );

  test(
    'does not cross-merge properties across different importance lanes',
    passthroughCSS('h1{column-width:10em;column-count:2 !important}')
  );
});

describe('fallback-sensitive var(), env(), and calc() cases', () => {
  test(
    'preserves earlier fallback and refuses merge when subsequent longhand uses var()',
    passthroughCSS('h1{column-width:12em;column-width:var(--w);column-count:3}')
  );

  test(
    'preserves earlier fallback and refuses merge when subsequent longhand uses calc(), which IE 11 parses only partially',
    passthroughCSS(
      'h1{column-width:12em;column-width:calc(10em + 2em);column-count:3}'
    )
  );

  test(
    'refuses merge when one longhand introduces unsupported env() without partner support',
    passthroughCSS(
      'h1{column-width:12em;column-width:env(col-w);column-count:3}'
    )
  );

  test(
    'merges when both components share identical env() support requirements',
    processCSS(
      'h1{column-width:env(col-w);column-count:env(col-c)}',
      'h1{columns:env(col-w) env(col-c)}'
    )
  );

  test(
    'preserves unmergeable pair using var() after earlier mergeable pair',
    processCSS(
      'h1{column-width:10em;column-count:2;column-width:var(--w);column-count:var(--c)}',
      'h1{columns:10em 2;column-width:var(--w);column-count:var(--c)}'
    )
  );
});

describe('equal-size versus larger replacement decisions', () => {
  test(
    'replaces with equal-size normalized shorthand when omitted initial value is dropped',
    processCSS('h1{column-width:auto;column-count:2}', 'h1{columns:2}')
  );

  test(
    'normalizes redundant initial value in shorthand',
    processCSS('h1{columns:12em auto}', 'h1{columns:12em}')
  );

  test(
    'normalizes both initial values in shorthand to single auto',
    processCSS('h1{columns:auto auto}', 'h1{columns:auto}')
  );
});

describe('newer syntax a browser may reject', () => {
  test(
    'should keep column-width before columns using dvw because browsers without dynamic viewport units drop the shorthand',
    processCSS(
      'a{column-width:10px;columns:2 10dvw}',
      'a{column-width:10px;columns:10dvw 2}'
    )
  );

  test(
    'should keep column-count before columns:revert-layer because browsers without it drop the shorthand',
    passthroughCSS('a{column-count:2;columns:revert-layer}')
  );

  test(
    'should still merge column-width and columns with the same longstanding units',
    processCSS('a{column-width:10px;columns:2 10px}', 'a{columns:10px 2}')
  );
});

describe('columns values that can set column-height or column-wrap', () => {
  for (const value of [
    'columns:var(--x)',
    'columns:inherit',
    'columns:--c()',
    'all:inherit',
    'all:var(--x)',
  ]) {
    test(
      `should not merge longhands beside ${value}`,
      passthroughCSS(`h1{${value}}h2{column-width:10em;column-count:2}`)
    );
  }

  for (const value of ['columns:initial', 'all:unset']) {
    test(
      `should merge longhands beside ${value}, which only resets`,
      processCSS(
        `h1{${value}}h2{column-width:10em;column-count:2}`,
        `h1{${value}}h2{columns:10em 2}`
      )
    );
  }
});

describe('columns values with a slash or a substitution', () => {
  test(
    'should merge longhands beside a columns whose slash and var() are inside calc(), which cannot set column-height',
    processCSS(
      'h1{columns:calc(var(--x)/2) 3}h2{column-width:10em;column-count:2}',
      'h1{columns:calc(var(--x)/2) 3}h2{columns:10em 2}'
    )
  );

  test(
    'should not merge longhands beside a var() that follows a function, since it can set column-height',
    passthroughCSS(
      'h1{columns:calc(1px)var(--x)}h2{column-width:10em;column-count:2}'
    )
  );

  test(
    'should keep a column-width before an invalid columns value with a slash, which browsers ignore',
    passthroughCSS('a{column-width:10px;columns:2/foo}')
  );

  test(
    'should keep a columns before one with a column-height, which older browsers ignore',
    passthroughCSS('a{columns:2;columns:2/5px}')
  );
});
