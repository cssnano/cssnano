import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeRules']);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

test(
  'should move a media block down past a write that a later rule of the same selector overrides',
  processCSS(
    '@media (min-width:640px){.foo{width:1px}}.bar{width:2px}@media (min-width:640px){.bar{width:3px}}',
    '.bar{width:2px}@media (min-width:640px){.foo{width:1px}.bar{width:3px}}'
  )
);

test(
  'should not move a media block past a write that the later rule only overrides with a value that is not valid',
  passthroughCSS(
    '@media (min-width:640px){.foo{width:1px}}.bar{width:2px}@media (min-width:640px){.bar{width:bleu}}'
  )
);

test(
  'should join a later media block up past an important write, which beats a normal declaration in any order',
  processCSS(
    '@media (min-width:640px){.foo{width:1px}}.bar{width:2px!important}@media (min-width:640px){.bar{width:3px}}',
    '@media (min-width:640px){.foo{width:1px}.bar{width:3px}}.bar{width:2px!important}'
  )
);

test(
  'should not move a media block past an important write that the later rule overrides only with a normal declaration, which loses to it',
  passthroughCSS(
    '@media (min-width:640px){.foo{width:1px!important}}.bar{width:2px!important;height:2px}@media (min-width:640px){.bar{width:3px;height:3px}}'
  )
);

test(
  'should move a media block down past an important write that the later rule overrides with an important declaration',
  processCSS(
    '@media (min-width:640px){.foo{width:1px!important}}.bar{width:2px!important;height:2px}@media (min-width:640px){.bar{width:3px!important;height:3px}}',
    '.bar{width:2px!important;height:2px}@media (min-width:640px){.foo{width:1px!important}.bar{width:3px!important;height:3px}}'
  )
);

// The screen block between the print blocks first stops their join, then
// moves down past the later print block, out of the way.
test(
  'should move a media block down past an overridden write once a block between them has moved away',
  processCSS(
    '@media print{.f{width:1px;height:1px}}@media screen{.f{height:9px}}.bar{width:2px}@media print{.bar{width:3px}}@media screen{.bar{width:4px}}',
    '.bar{width:2px}@media print{.f{width:1px;height:1px}.bar{width:3px}}@media screen{.f{height:9px}.bar{width:4px}}'
  )
);

test(
  'should not move a media block past a write whose selector list no later rule shares',
  passthroughCSS(
    '@media (min-width:640px){.foo{width:1px}}.bar{width:2px}@media (min-width:640px){.baz{width:3px}}'
  )
);

test(
  'should not move a media block past a rule with a nested block, whose declarations a later rule overrides',
  passthroughCSS(
    '@media (min-width:640px){.foo{width:1px}}.bar{width:2px;.n{top:0}}@media (min-width:640px){.bar{width:3px}}'
  )
);

test(
  'should move a media block down past a rule whose other declarations conflict with nothing in the block',
  processCSS(
    '@media (min-width:640px){.foo{width:1px}}.bar{width:2px;top:0}@media (min-width:640px){.bar{width:3px}}',
    '.bar{width:2px;top:0}@media (min-width:640px){.foo{width:1px}.bar{width:3px}}'
  )
);

const others = Array.from({ length: 64 }, (_, i) => `--p${i}:0`).join(';');

test(
  'should not move a media block past a write whose override comes too far into the later rule, which bounds the cost of the check',
  passthroughCSS(
    `@media (min-width:640px){.foo{width:1px}}.bar{width:2px}@media (min-width:640px){.bar{${others};width:3px}}`
  )
);

// The later block cannot move up past `height:2px`, so the earlier one moves
// down; an important override wins over the normal write in any order.
test(
  'should move a media block down past a normal write that the later rule overrides with an important declaration',
  processCSS(
    '@media (min-width:640px){.foo{width:1px}}.bar{width:2px;height:2px}@media (min-width:640px){.bar{width:3px!important;height:3px}}',
    '.bar{width:2px;height:2px}@media (min-width:640px){.foo{width:1px}.bar{width:3px!important;height:3px}}'
  )
);
